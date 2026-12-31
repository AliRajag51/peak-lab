import "server-only";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { catalogRead } from "./store-api";
import { readAllPages } from "../catalog/pages";
import { storeUrl } from "./backend";
import { parseQuietHours, refreshDue } from "../catalog/refresh-policy";
import { mapCatalog } from "../catalog/map";
import { PRESENTATION } from "../../data/presentation";
import { certificates, setCoaLibrary } from "../../data/certificates";
import { getCoaLibrary } from "../coa/library";
import { getShippingRule } from "./shipping-rule";
import { atMost, changedAt, keepAlive } from "./changes";
import { getReviewSummary } from "../reviews/wiser";
import { LOCAL_ALIASES, REPLACED_SLUGS } from "../../data/merchandising";

/*
 * The catalogue, read from the live WooCommerce Store API (WOOCOMMERCE_URL)
 * and shaped for the Peak Lab UI (Voltera's src/lib/wp/catalog.js pattern).
 * When the live store cannot be read (no WOOCOMMERCE_URL, or no live read yet),
 * the storefront shows the saved copy of the same public catalogue,
 * fixtures/catalog/catalog.json (scripts/save-catalog-snapshot.mjs), marked
 * stale, so visitors always see the shop. Orders still go through WooCommerce,
 * which charges its own current prices; the cart says when it is not connected.
 *
 *  - Anonymous GET /wc/store/v1/products (+ variations), 100 a page with
 *    trimmed _fields, one request at a time, cached by Next for
 *    CATALOG_REVALIDATE seconds (default 3600).
 *  - At most one refresh per CATALOG_REVALIDATE, in the background; pages are
 *    served from the last good live read meanwhile (kept in memory and in a
 *    state file, .local/ locally, the temp folder on Vercel).
 *  - When WordPress reports a change it is read again on the next view
 *    (src/lib/wp/changes.js), which waits a few seconds for it at most.
 *  - A read slower than CATALOG_SLOW_MS (default 20 s) or failing stops at
 *    once. With a good copy in hand the next try waits for the store's quiet
 *    hours (CATALOG_QUIET_HOURS, default 1-6 America/New_York); with none, it
 *    is retried at most once a minute.
 */

export const CATALOG_TAG = "catalog";
const REVALIDATE = Math.max(300, Number(process.env.CATALOG_REVALIDATE) || 3600);

const PRODUCT_FIELDS = [
  "id", "name", "slug", "parent", "type", "permalink", "sku", "short_description", "description",
  "on_sale", "prices", "images", "categories", "attributes", "variations", "is_purchasable",
  "is_in_stock", "is_on_backorder", "low_stock_remaining", "stock_availability",
].join(",");
const VARIATION_FIELDS = [
  "id", "parent", "sku", "variation", "prices", "images", "is_purchasable", "is_in_stock",
  "is_on_backorder", "low_stock_remaining", "stock_availability", "attributes",
].join(",");

const SNAPSHOT = path.join(process.cwd(), "fixtures", "catalog", "catalog.json");
let snapshot; // { source, fetchedAt, raw } or null

async function loadSnapshot() {
  if (snapshot !== undefined) return snapshot;
  try {
    const data = JSON.parse(await readFile(SNAPSHOT, "utf8"));
    snapshot = data?.raw?.products?.length ? data : null;
  } catch {
    snapshot = null;
  }
  return snapshot;
}

const SAVED = process.env.VERCEL
  ? path.join(os.tmpdir(), "peak-lab-catalog-live.json")
  : path.join(process.cwd(), ".local", "catalog-live.json");
const SLOW_MS = Math.max(5000, Number(process.env.CATALOG_SLOW_MS) || 20_000);
const COLD_RETRY_MS = 60_000;
const POLICY = {
  revalidateMs: REVALIDATE * 1000,
  quiet: parseQuietHours(process.env.CATALOG_QUIET_HOURS || "1-6"),
  timeZone: process.env.CATALOG_QUIET_TZ || "America/New_York",
};

function slowError(path, ms) {
  return Object.assign(new Error(`Store API took ${ms} ms for ${path.split("?")[0]}`), { code: "catalog_slow" });
}

// One request at a time on purpose (low load on WordPress). Every product is accounted for: see pages.js.
function allPages(query) {
  const stamp = Date.now();
  return readAllPages(
    async (page, again) => {
      const path = `/products?${query}&per_page=100&page=${page}${again ? `&again=${stamp}` : ""}`;
      const answer = await catalogRead(path, { revalidate: REVALIDATE, tags: [CATALOG_TAG] });
      // A slow answer means a busy store: stop here, do not ask for the next page.
      if (answer.ms > SLOW_MS) throw slowError(path, answer.ms);
      return answer;
    },
    (count) => console.warn(`[catalog] the pages did not add up (${count} different rows): reading them again`),
  );
}

// Best-selling product ids, WooCommerce's own order (total sales): one small GET.
// A slow answer stops the refresh like any other read; any other failure only
// leaves the bestsellers on the merchandising list.
async function readPopular() {
  const path = "/products?orderby=popularity&order=desc&per_page=100&_fields=id";
  try {
    const { data, ms } = await catalogRead(path, { revalidate: REVALIDATE, tags: [CATALOG_TAG] });
    if (ms > SLOW_MS) throw slowError(path, ms);
    return Array.isArray(data) ? data.map((row) => row.id).filter(Number.isInteger) : null;
  } catch (error) {
    if (error.code === "catalog_slow") throw error;
    console.warn(`[catalog] bestseller order not read (${error.message}); keeping the merchandising list`);
    return null;
  }
}

async function readLive() {
  const products = await allPages(`_fields=${PRODUCT_FIELDS}`);
  const variations = await allPages(`type=variation&_fields=${VARIATION_FIELDS}`);
  const popular = await readPopular();
  return { products, variations, popular, fetchedAt: new Date().toISOString() };
}

// --- saved state: last good live read + refresh bookkeeping ------------------

let live = null; // { raw, fetchedAt, lastAttempt, slow, lastError, source }
let refreshing = null;

async function loadState() {
  if (live) return live;
  try {
    live = JSON.parse(await readFile(SAVED, "utf8"));
    // A copy read from another store (e.g. an old test site) is not this store's data.
    if (live.source !== storeUrl()) throw new Error("other store");
  } catch {
    live = { raw: null, fetchedAt: null, lastAttempt: null, slow: false, lastError: null, source: storeUrl() };
  }
  return live;
}

async function saveState() {
  await mkdir(path.dirname(SAVED), { recursive: true });
  const temp = `${SAVED}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(live));
  await rename(temp, SAVED);
}

async function refresh() {
  live.lastAttempt = Date.now();
  try {
    const raw = await readLive();
    if (!raw.products.length) throw Object.assign(new Error("empty catalogue"), { code: "catalog_empty" });
    // As old as its start: a change saved while it was being read is not in it.
    live = { raw, fetchedAt: live.lastAttempt, lastAttempt: live.lastAttempt, slow: false, lastError: null, source: storeUrl() };
    console.info(`[catalog] live catalogue read: ${raw.products.length} products, ${raw.variations.length} variations`);
  } catch (error) {
    live.slow = true;
    live.lastError = `${new Date().toISOString()} ${error.code || error.status || "error"}: ${error.message}`.slice(0, 300);
    console.warn(`[catalog] live read stopped (${live.lastError})`);
  }
  await saveState().catch((error) => console.warn(`[catalog] could not save ${SAVED}: ${error.message}`));
}

function dueBecause(state, now, changed) {
  // Nothing to show yet: try again, but at most once a minute.
  if (!state.raw) return !state.lastAttempt || now - state.lastAttempt > COLD_RETRY_MS ? "first_read" : null;
  const { due, reason } = refreshDue(state, now, { ...POLICY, changedAt: changed });
  return due ? reason : null;
}

/** Last good live copy (or null), starting a refresh when one is due. */
async function liveCatalogue() {
  const state = await loadState();
  const why = refreshing ? null : dueBecause(state, Date.now(), await changedAt());
  if (why && !refreshing) {
    refreshing = refresh().finally(() => {
      refreshing = null;
    });
    keepAlive(refreshing);
    if (why === "changed") await atMost(refreshing, 3000);
  }
  // Nothing saved yet: wait for this read.
  if (!state.raw && refreshing) await refreshing;
  return live.raw ? live : null;
}

/** Status for diagnostics (no data). */
export async function liveCatalogStatus() {
  const state = await loadState();
  return {
    connected: Boolean(storeUrl()),
    fetchedAt: state.fetchedAt ? new Date(state.fetchedAt).toISOString() : null,
    lastAttempt: state.lastAttempt ? new Date(state.lastAttempt).toISOString() : null,
    slow: Boolean(state.slow),
    lastError: state.lastError || null,
    next: state.raw ? refreshDue(state, Date.now(), POLICY).reason : "first_read",
  };
}

// Mapped catalogue per (raw read, COA library) pair.
let shaped = null; // { raw, coa, value }

function shape(raw, coa) {
  if (shaped && shaped.raw === raw && shaped.coa === coa) return shaped.value;
  const { products, legacy } = mapCatalog(raw, {
    localProducts: PRESENTATION,
    aliases: LOCAL_ALIASES,
    replaced: REPLACED_SLUGS,
    certificates,
  });
  // The COA library travels with the catalogue so the browser shows the same batches.
  const value = { products, legacy, coa: coa || null, ...(raw.popular?.length ? { popular: raw.popular } : {}) };
  shaped = { raw, coa, value };
  return value;
}

/* The saved public catalogue when the live store cannot be read; null only when there is no saved copy either. */
async function snapshotCatalogue(coa) {
  const saved = await loadSnapshot();
  if (!saved) return null;
  return { ...shape(saved.raw, coa), meta: { source: "snapshot", fetchedAt: saved.fetchedAt, stale: true } };
}

/**
 * The mapped live catalogue; when the store cannot be read (no WOOCOMMERCE_URL,
 * or no live read has succeeded yet), the saved copy. Null only when neither
 * exists, and then the storefront shows "Store not connected".
 */
export async function getStorefrontCatalog() {
  if (!storeUrl()) return snapshotCatalogue(null);

  // Live COA library first: product pages link to its current batches.
  const coa = await getCoaLibrary();
  if (coa) setCoaLibrary(coa);

  const state = await liveCatalogue();
  if (!state) return snapshotCatalogue(coa);

  const [shipping, reviews] = [await getShippingRule(), await getReviewSummary()];
  const stale = Date.now() - state.fetchedAt > REVALIDATE * 1000;
  return {
    ...shape(state.raw, coa),
    meta: { source: "live", fetchedAt: new Date(state.fetchedAt).toISOString(), stale },
    ...(shipping ? { shipping } : {}),
    ...(reviews ? { reviews } : {}),
  };
}

export async function getCatalogProduct(slug) {
  const catalog = await getStorefrontCatalog();
  return catalog?.products.find((product) => product.slug === slug) || null;
}
