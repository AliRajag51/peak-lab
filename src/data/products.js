/*
 * The storefront catalogue store.
 *
 * Components import `products`, `bestsellers`, `findProduct`, ... from here.
 * The values are the live WooCommerce catalogue (mapped on the server by
 * src/lib/wp/catalog.js), installed once with setCatalog() before the app
 * renders; ES module live bindings make them visible to every importer.
 * Until then — and whenever the store is not connected — every list is empty:
 * there is no local or design product data.
 */

import { registerCompounds, certificates, setCoaLibrary } from "./certificates";
import { BESTSELLER_SLUGS, HERO_SLUGS, HOME_HIDDEN_SLUGS, KIT_SLUGS } from "./merchandising";
import { PRESENTATION, money } from "./presentation";
import { setShippingRule } from "./rewards";
import { setReviewSummary } from "./reviews";
import { memberPrices } from "./member";
import { bestFirst } from "./shop-order";

export { money, price, COA_LIBRARY } from "./presentation";
export { memberPrice } from "./member";

export let products = [];
export let bestsellers = [];
// Every product, WooCommerce's best sellers first: the shop's own order (Devin, 22 Dec 2026).
export let bestsellersFirst = [];
export let homeBestsellers = [];
export let newArrivals = [];
export let kitProducts = [];
export let heroProducts = [];
export let memberships = [];
export let catalogMeta = { source: "none", fetchedAt: null, stale: false };
// False until a live catalogue is installed: the app then shows "Store not connected".
export let storeConnected = false;
// Whether the checkout handoff can open WooCommerce's checkout from here
// (false against the live store until go-live: it needs a WordPress setting).
export let checkoutAvailable = false;

// Offer figures shown in banners and headings, worked out from WooCommerce's own
// regular and sale prices (never typed in): the highest sale percentage among
// the 10-vial kits, and across the whole catalogue.
const salePercent = (v) => (v?.was > v?.price ? Math.floor((1 - v.price / v.was) * 100) : 0);
const bestSale = (list) => Math.max(0, ...list.flatMap((p) => (p.sizes || []).map(salePercent)));
export let kitSaving = 0;
export let saleUpTo = 0;

let legacy = {};
let installed = null;

const pick = (list, slugs) => slugs.map((slug) => list.find((p) => p.id === slug)).filter(Boolean);

/** Install the mapped catalogue from the server. Idempotent per payload. */
export function setCatalog(catalog) {
  if (!catalog || catalog === installed || !Array.isArray(catalog.products) || !catalog.products.length) return;
  installed = catalog;
  // The live COA library, when the server read it; otherwise the snapshot stays.
  setCoaLibrary(catalog.coa);
  // WooCommerce's free-shipping threshold, when the server could read it.
  setShippingRule(catalog.shipping);
  // WiserReview's rating and review count, when the server could read them.
  setReviewSummary(catalog.reviews);

  const all = catalog.products;
  storeConnected = true;
  checkoutAvailable = catalog.checkout === true;
  // The design's membership card art (presentation only); name, term and price are WooCommerce's.
  const cards = new Map(
    PRESENTATION.filter((entry) => entry.card).map((entry) => [catalog.legacy?.[entry.id] || entry.id, entry.card]),
  );

  memberships = all
    .filter((p) => p.category === "membership")
    .map((p) => {
      const card = cards.get(p.id);
      return card ? { ...p, image: card, sizes: p.sizes.map((s) => ({ ...s, image: card })) } : p;
    });
  products = all.filter((p) => p.category !== "membership").map((p) => ({ ...p, member: memberLabel(p) }));
  // WooCommerce's best sellers (by total sales) when the live read included them;
  // otherwise the merchandising list.
  const popular = (catalog.popular || [])
    .map((wcId) => products.find((p) => p.wcId === wcId))
    .filter((p) => p && p.sizes?.length);
  const ranked = popular.length >= 4 ? popular : pick(products, BESTSELLER_SLUGS);
  bestsellersFirst = bestFirst(ranked, products);
  bestsellers = ranked.slice(0, BESTSELLER_SLUGS.length);
  homeBestsellers = ranked.filter((p) => !HOME_HIDDEN_SLUGS.includes(p.id)).slice(0, BESTSELLER_SLUGS.length);
  heroProducts = pick(products, HERO_SLUGS).map(withDesignVial);
  kitProducts = pick(products, KIT_SLUGS);
  newArrivals = products.filter((p) => p.wcCategories?.includes("new-arrivals"));
  kitSaving = bestSale(products.filter((p) => p.category === "kits"));
  saleUpTo = bestSale(products);
  legacy = catalog.legacy || {};
  catalogMeta = catalog.meta || catalogMeta;

  registerCompounds(products.map((p) => [p.id, p.compound]));
  // The COA library links each certificate back to the main product of its compound.
  for (const certificate of certificates) {
    const main =
      products.find((p) => p.compound === certificate.compound && !["kits", "sprays"].includes(p.category)) ||
      products.find((p) => p.compound === certificate.compound);
    if (main) certificate.product = main.id;
  }
}

// "Member price" as WordPress shows it: 20% off, or the range across the sizes.
function memberLabel(product) {
  const range = memberPrices(product.sizes);
  if (!range) return null;
  return range[0] === range[1] ? money(range[0]) : `${money(range[0])}–${money(range[1])}`;
}

// The hero stage needs a transparent cut-out; fall back to the product photo.
function withDesignVial(product) {
  return product.vial ? product : { ...product, vial: product.image };
}

/** The WooCommerce 10-vial kit of the same compound (matched by SKU code), or null. */
export const kitFor = (product) =>
  !product?.compound || product.category === "kits"
    ? null
    : products.find((p) => p.category === "kits" && p.compound === product.compound) || null;

/** WooCommerce sale percentage of a product's first size (0 when not on sale). */
export const kitOff = (kit) => salePercent(kit?.sizes?.[0]);

/** Any item that can sit in the cart. Accepts WooCommerce slugs and old design ids. */
export const findProduct = (id) => {
  const slug = legacy[id] || id;
  return products.find((item) => item.id === slug) || memberships.find((item) => item.id === slug);
};
