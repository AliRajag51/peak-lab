import "server-only";
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import path from "node:path";
import { catalogRead } from "./store-api";
import { parseQuietHours, refreshDue } from "../catalog/refresh-policy";
import { mapCatalog } from "../catalog/map";
import * as design from "../../data/local-catalog";
import { atomizerRows, caseRows } from "../../data/catalog";
import { certificates, setCoaLibrary } from "../../data/certificates";
import { getCoaLibrary } from "../coa/library";
import { getShippingRule } from "./shipping-rule";
import { getReviewSummary } from "../reviews/wiser";
import { LOCAL_ALIASES } from "../../data/merchandising";

/*
 * The catalogue, read from WooCommerce's public Store API and shaped for the
 * Peak Lab UI (Voltera's src/lib/wp/catalog.js pattern).
 *
 * CATALOG_SOURCE
 *   snapshot (default) — fixtures/store-api/catalog-snapshot.json, a one-time
 *                        read of the public Store API. Zero production traffic
 *                        during development.
 *   live               — anonymous GET /wc/store/v1/products (+ variations) on
 *                        CATALOG_URL (the live store), paged 100 at a time with
 *                        trimmed _fields, one request at a time. At most one
 *                        refresh per CATALOG_REVALIDATE seconds (default 3600),
 *                        run in the background (pages never wait for
 *                        WordPress). Every good read is saved to
 *                        .local/catalog-live.json and served until the next
 *                        one. A read slower than CATALOG_SLOW_MS (default 10 s)
 *                        or failing stops at once, keeps the last good copy and
 *                        waits for the store's quiet hours (CATALOG_QUIET_HOURS,
 *                        default 1-6, America/New_York) before trying again.
 *   design             — the original hand-typed design data, no WooCommerce.
 *
 * Only public catalogue reads happen here; the production guard refuses
 * anything else.
 */

export const CATALOG_TAG = "catalog";
const REVALIDATE = Math.max(300, Number(process.env.CATALOG_REVALIDATE) || 3600);
const SNAPSHOT = path.join(process.cwd(), "fixtures", "store-api", "catalog-snapshot.json");

const PRODUCT_FIELDS = [
  "id", "name", "slug", "parent", "type", "permalink", "sku", "short_description", "description",
  "on_sale", "prices", "images", "categories", "attributes", "variations", "is_purchasable",
  "is_in_stock", "is_on_backorder", "low_stock_remaining", "stock_availability",
].join(",");
const VARIATION_FIELDS = [
  "id", "parent", "sku", "variation", "prices", "images", "is_purchasable", "is_in_stock",
  "is_on_backorder", "low_stock_remaining", "stock_availability", "attributes",
].join(",");

export function catalogSource() {
  const value = String(process.env.CATALOG_SOURCE || "snapshot").toLowerCase();
  return ["snapshot", "live", "design"].includes(value) ? value : "snapshot";
}

async function readSnapshot() {
  return JSON.parse(await readFile(SNAPSHOT, "utf8"));
}

const SAVED = path.join(process.cwd(), ".local", "catalog-live.json");
const SLOW_MS = Math.max(3000, Number(process.env.CATALOG_SLOW_MS) || 10_000);
const POLICY = {
  revalidateMs: REVALIDATE * 1000,
  quiet: parseQuietHours(process.env.CATALOG_QUIET_HOURS || "1-6"),
  timeZone: process.env.CATALOG_QUIET_TZ || "America/New_York",
};

function slowError(path, ms) {
  return Object.assign(new Error(`Store API took ${ms} ms for ${path.split("?")[0]}`), { code: "catalog_slow" });
}

async function allPages(query) {
  const rows = [];
  // Sequential on purpose: one request at a time keeps load on WordPress low.
  for (let page = 1; page <= 10; page += 1) {
    const path = `/products?${query}&per_page=100&page=${page}`;
    const { data, totalPages, ms } = await catalogRead(path, { revalidate: REVALIDATE, tags: [CATALOG_TAG] });
    // A slow answer means a busy store: stop here, do not ask for the next page.
    if (ms > SLOW_MS) throw slowError(path, ms);
    if (!Array.isArray(data)) break;
    rows.push(...data);
    if (page >= totalPages || data.length < 100) break;
  }
  return rows;
}

async function readLive() {
  const products = await allPages(`_fields=${PRODUCT_FIELDS}`);
  const variations = await allPages(`type=variation&_fields=${VARIATION_FIELDS}`);
  return { products, variations, fetchedAt: new Date().toISOString() };
}

// --- saved state: last good live read + refresh bookkeeping ------------------

let live = null; // { raw, fetchedAt, lastAttempt, slow, lastError }
let refreshing = null;

async function loadState() {
  if (live) return live;
  try {
    live = JSON.parse(await readFile(SAVED, "utf8"));
  } catch {
    live = { raw: null, fetchedAt: null, lastAttempt: null, slow: false, lastError: null };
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
  await saveState().catch(() => {});
  try {
    const raw = await readLive();
    if (!raw.products.length) throw Object.assign(new Error("empty catalogue"), { code: "catalog_empty" });
    live = { raw, fetchedAt: Date.now(), lastAttempt: live.lastAttempt, slow: false, lastError: null };
    console.info(`[catalog] live catalogue refreshed: ${raw.products.length} products, ${raw.variations.length} variations`);
  } catch (error) {
    live.slow = true;
    live.lastError = `${new Date().toISOString()} ${error.code || error.status || "error"}: ${error.message}`.slice(0, 300);
    console.warn(`[catalog] live read stopped (${live.lastError}); keeping the last good copy until quiet hours`);
  }
  await saveState().catch((error) => console.warn(`[catalog] could not save ${SAVED}: ${error.message}`));
}

/** Last good live copy (or null), starting a background refresh when one is due. */
async function liveCatalogue() {
  const state = await loadState();
  if (!refreshing && refreshDue(state, Date.now(), POLICY).due) {
    refreshing = refresh().finally(() => {
      refreshing = null;
    });
  }
  // Nothing saved yet: wait for this first read (it may fall back to the snapshot).
  if (!state.raw && refreshing) await refreshing;
  return live.raw ? live : null;
}

/** For /api/revalidate: the next view refreshes (still subject to quiet hours after a slow read). */
export async function forgetLiveCatalog() {
  const state = await loadState();
  state.fetchedAt = null;
  state.lastAttempt = null;
  await saveState().catch(() => {});
}

/** Status for diagnostics (no data). */
export async function liveCatalogStatus() {
  const state = await loadState();
  return {
    source: catalogSource(),
    fetchedAt: state.fetchedAt ? new Date(state.fetchedAt).toISOString() : null,
    lastAttempt: state.lastAttempt ? new Date(state.lastAttempt).toISOString() : null,
    slow: Boolean(state.slow),
    lastError: state.lastError || null,
    next: refreshDue(state, Date.now(), POLICY).reason,
  };
}

// Design products that never reach the shop list but still enrich live ones.
function designProducts() {
  const atomizers = atomizerRows.map(([id, name]) => ({ id, name }));
  const cases = caseRows.map(([id, name, fits]) => ({ id, name, className: fits }));
  return [...design.products, ...design.memberships, ...atomizers, ...cases];
}

// Mapped catalogue per (raw read, COA library) pair.
let shaped = null; // { raw, coa, meta, value }

function shape(raw, meta, coa) {
  if (shaped && shaped.raw === raw && shaped.coa === coa && shaped.meta.source === meta.source) return shaped.value;
  const { products, legacy } = mapCatalog(raw, {
    localProducts: designProducts(),
    aliases: LOCAL_ALIASES,
    certificates,
  });
  // The COA library travels with the catalogue so the browser shows the same batches.
  const value = { products, legacy, meta, coa: coa || null };
  shaped = { raw, coa, meta, value };
  return value;
}

let snapshotMemo = null;

/** The mapped catalogue, or null in design mode (the client keeps design data). */
export async function getStorefrontCatalog() {
  const source = catalogSource();
  if (source === "design") return null;

  // Live COA library first: product pages link to its current batches.
  const coa = await getCoaLibrary();
  if (coa) setCoaLibrary(coa);

  if (source === "live") {
    const shipping = await getShippingRule();
    const reviews = await getReviewSummary();
    const extra = { ...(shipping ? { shipping } : {}), ...(reviews ? { reviews } : {}) };
    const state = await liveCatalogue();
    if (state) {
      const stale = Date.now() - state.fetchedAt > REVALIDATE * 1000;
      const value = shape(state.raw, { source: "live", fetchedAt: new Date(state.fetchedAt).toISOString(), stale }, coa);
      return { ...value, ...extra };
    }
    const raw = snapshotMemo || (snapshotMemo = await readSnapshot());
    const value = shape(raw, { source: "snapshot", fetchedAt: raw.fetchedAt, stale: true }, coa);
    return { ...value, ...extra };
  }

  const raw = snapshotMemo || (snapshotMemo = await readSnapshot());
  return shape(raw, { source: "snapshot", fetchedAt: raw.fetchedAt, stale: false }, coa);
}

export async function getCatalogProduct(slug) {
  const catalog = await getStorefrontCatalog();
  return catalog?.products.find((product) => product.slug === slug) || null;
}
