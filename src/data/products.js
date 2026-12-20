/*
 * The storefront catalogue store.
 *
 * Components import `products`, `bestsellers`, `findProduct`, ... from here, as
 * they did when this file held hand-typed data. The values are now the live
 * WooCommerce catalogue (mapped on the server by src/lib/wp/catalog.js) and
 * are installed once with setCatalog() before the app renders. ES module live
 * bindings make the new values visible to every importer.
 *
 * Until setCatalog() runs (or when CATALOG_SOURCE=design), the original design
 * data in ./local-catalog.js is used unchanged.
 */

import * as design from "./local-catalog";
import { registerCompounds, certificates, setCoaLibrary } from "./certificates";
import { BESTSELLER_SLUGS, HERO_SLUGS, KIT_SLUGS } from "./merchandising";
import { setShippingRule } from "./rewards";
import { setReviewSummary } from "./reviews";

export { money, price, moreProducts, COA_LIBRARY } from "./local-catalog";

// LOCAL BUSINESS RULE (fixture): member discount used by the browser-only cart.
// In the WooCommerce-backed cart, WooCommerce Memberships applies the real
// discount and its totals are shown instead.
export const MEMBER_DISCOUNT = design.MEMBER_DISCOUNT;

export let products = design.products;
export let bestsellers = design.bestsellers;
export let newArrivals = design.newArrivals;
export let kitProducts = design.kitProducts;
export let heroProducts = design.heroProducts;
export let memberships = design.memberships;
export let catalogMeta = { source: "design", fetchedAt: null, stale: false };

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
  const designMembers = new Map(design.memberships.map((m) => [catalog.legacy?.[m.id] || m.id, m]));

  memberships = all
    .filter((p) => p.category === "membership")
    .map((p) => {
      const card = designMembers.get(p.id);
      // The design's membership card art and term label; price stays WooCommerce's.
      return card
        ? { ...p, image: card.image, sizes: p.sizes.map((s, i) => ({ ...s, size: card.sizes[i]?.size || s.size, image: card.image })) }
        : p;
    });
  products = all.filter((p) => p.category !== "membership");
  bestsellers = pick(products, BESTSELLER_SLUGS);
  heroProducts = pick(products, HERO_SLUGS).map(withDesignVial);
  kitProducts = pick(products, KIT_SLUGS);
  newArrivals = products.filter((p) => p.wcCategories?.includes("new-arrivals"));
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

// The hero stage needs a transparent cut-out; fall back to the product photo.
function withDesignVial(product) {
  return product.vial ? product : { ...product, vial: product.image };
}

/** Any item that can sit in the cart. Accepts WooCommerce slugs and old design ids. */
export const findProduct = (id) => {
  const slug = legacy[id] || id;
  return products.find((item) => item.id === slug) || memberships.find((item) => item.id === slug);
};
