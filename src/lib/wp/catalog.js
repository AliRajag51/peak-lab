import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { storeApi } from "./store-api";
import { mapCatalog } from "../catalog/map";
import * as design from "../../data/local-catalog";
import { atomizerRows, caseRows } from "../../data/catalog";
import { certificates } from "../../data/certificates";
import { LOCAL_ALIASES } from "../../data/merchandising";

/*
 * The catalogue, read from WooCommerce's public Store API and shaped for the
 * Peak Lab UI (Voltera's src/lib/wp/catalog.js pattern).
 *
 * CATALOG_SOURCE
 *   snapshot (default) — fixtures/store-api/catalog-snapshot.json, a one-time
 *                        read of the public Store API. Zero production traffic
 *                        during development.
 *   live               — anonymous GET /wc/store/v1/products (+ variations),
 *                        paged 100 at a time with trimmed _fields, cached for
 *                        CATALOG_REVALIDATE seconds (default 3600). Falls back
 *                        to the snapshot if WordPress is slow or failing.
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

async function allPages(query) {
  const rows = [];
  // Sequential on purpose: one request at a time keeps load on WordPress low.
  for (let page = 1; page <= 10; page += 1) {
    const { data, totalPages } = await storeApi(`/products?${query}&per_page=100&page=${page}`, {
      revalidate: REVALIDATE,
      tags: [CATALOG_TAG],
    });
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

// Design products that never reach the shop list but still enrich live ones.
function designProducts() {
  const atomizers = atomizerRows.map(([id, name]) => ({ id, name }));
  const cases = caseRows.map(([id, name, fits]) => ({ id, name, className: fits }));
  return [...design.products, ...design.memberships, ...atomizers, ...cases];
}

let snapshotMemo = null;

function shape(raw, meta) {
  const { products, legacy } = mapCatalog(raw, {
    localProducts: designProducts(),
    aliases: LOCAL_ALIASES,
    certificates,
  });
  return { products, legacy, meta };
}

/** The mapped catalogue, or null in design mode (the client keeps design data). */
export async function getStorefrontCatalog() {
  const source = catalogSource();
  if (source === "design") return null;

  if (source === "live") {
    try {
      const raw = await readLive();
      return shape(raw, { source: "live", fetchedAt: raw.fetchedAt, stale: false });
    } catch (error) {
      console.warn(`[catalog] live read failed (${error.code || error.status || error.message}); using snapshot`);
      const raw = await readSnapshot();
      return shape(raw, { source: "snapshot", fetchedAt: raw.fetchedAt, stale: true });
    }
  }

  if (!snapshotMemo) {
    const raw = await readSnapshot();
    snapshotMemo = shape(raw, { source: "snapshot", fetchedAt: raw.fetchedAt, stale: false });
  }
  return snapshotMemo;
}

export async function getCatalogProduct(slug) {
  const catalog = await getStorefrontCatalog();
  return catalog?.products.find((product) => product.slug === slug) || null;
}
