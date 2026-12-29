import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ADS_ID,
  EDGETAG_URL,
  GTM_ID,
  META_PIXEL,
  OMNISEND_BRAND,
  X_PIXEL,
  cartState,
  headScript,
  originalImage,
  pageContent,
  setTrackCatalog,
  signedIn,
  trackAddToCartFull,
  trackingMode,
} from "../src/lib/tracking.js";

test("the tags are live WordPress's own accounts", () => {
  assert.equal(GTM_ID, "GTM-PRTXSTGK");
  assert.equal(ADS_ID, "AW-17759277697");
  assert.equal(META_PIXEL, "1471222031536383");
  assert.deepEqual(X_PIXEL, { id: "rnh44", contentView: "tw-rnh44-rnm2r", addToCart: "tw-rnh44-rnm2p" });
  assert.equal(EDGETAG_URL, "https://ftmzi.peaklabpeptides.com");
  assert.equal(OMNISEND_BRAND, "696fedfa2938b22c71a04787");
});

test("a production build sends; development and test copies only queue", () => {
  assert.equal(trackingMode({ NODE_ENV: "production" }), "on");
  assert.equal(trackingMode({ NODE_ENV: "development" }), "dry");
  assert.equal(trackingMode({ NODE_ENV: "production", TRACKING: "dry" }), "dry");
  assert.equal(trackingMode({ NODE_ENV: "production", TRACKING: "off" }), "off");
  assert.equal(trackingMode({ NODE_ENV: "development", TRACKING: "on" }), "on");
});

test("the <head> code parses, loads the scripts only when on, and never carries the skimmer", () => {
  const on = headScript("on");
  const dry = headScript("dry");
  for (const code of [on, dry]) assert.doesNotThrow(() => new Function(code));
  assert.equal(headScript("off"), "");
  for (const host of ["bhs.peaklabpeptides.com", "static.ads-twitter.com/uwt.js", "connect.facebook.net", "googletagmanager.com/gtag/js"]) {
    assert.ok(on.includes(host), host);
    assert.ok(!dry.includes(`src='https://${host}`) && !dry.includes(`"https://${host}`), `dry loads ${host}`);
  }
  assert.ok(dry.includes(`fbq('init','${META_PIXEL}')`) && dry.includes(`twq('config','${X_PIXEL.id}')`));
  // The obfuscated payment script on live WordPress starts like this; it is not copied.
  assert.ok(!on.includes("function J(P,m)"));
});

test("images are reported as WordPress's own file", () => {
  const file = "https://peaklabpeptides.com/wp-content/uploads/2025/11/BPC157.jpg";
  assert.equal(originalImage(`/_next/image?url=${encodeURIComponent(file)}&w=640&q=80`), file);
  assert.equal(originalImage(file), file);
  assert.equal(originalImage(""), "");
});

test("the cart state counts quantities and line totals", () => {
  const state = cartState({ items: [{ id: 426, quantity: 2, lineTotal: 97.16 }, { id: 475, quantity: 1, lineTotal: 61.63 }] });
  assert.equal(state.quantity, 3);
  assert.equal(Math.round(state.value * 100), 15879);
  assert.deepEqual(state.lines[0], { id: 426, qty: 2, total: 97.16 });
  assert.equal(cartState(null), null);
});

test("GTM4WP's customer details come from the account in WooCommerce's fields", async () => {
  assert.equal(signedIn(null), null);
  assert.equal(signedIn({ user: null }), null);
  const user = signedIn({
    user: { first_name: "Ada", last_name: "Lab", email: "ada@example.com" },
    orders: [{ total: 100 }, { total: 23.5 }],
    orders_total: 2,
    addresses: { billing: { first_name: "Ada", address_1: "1 Main St", city: "Watertown", state: "SD", postcode: "57201", country: "US", phone: "555" }, shipping: {} },
  });
  assert.equal(user.orders, 2);
  assert.equal(user.spent, 123.5);
  const content = await pageContent(user);
  assert.equal(content.customerFirstName, "Ada");
  assert.equal(content.customerBillingAddress1, "1 Main St");
  assert.equal(content.customerBillingCountry, "US");
  assert.equal(content.customerBillingEmail, "ada@example.com");
  assert.match(content.customerBillingEmailHash, /^[0-9a-f]{64}$/);
  const empty = await pageContent(null);
  assert.equal(empty.customerTotalOrders, 0);
  assert.equal(empty.customerBillingEmail, "");
});

test("an add to cart sends the event the GA4 and Google Ads tags wait for", () => {
  globalThis.window = { dataLayer: [] };
  try {
    setTrackCatalog([
      { slug: "a", name: "Vial A", wcId: 10, wcCategoryNames: ["All Products", "Peptides"], sizes: [{ variationId: 11, size: "5 mg", price: 40.1, sku: "A5", inStock: true }] },
      { slug: "b", name: "Water", wcId: 20, wcCategoryNames: [], sizes: [{ size: "3 ml", price: 14.4, inStock: true }] },
    ]);
    trackAddToCartFull(11, 3);
    trackAddToCartFull(20, 1);
    trackAddToCartFull(99, 1); // not in the catalogue
    trackAddToCartFull(11, 0);
    assert.deepEqual(window.dataLayer, [
      { ecommerce: null },
      { event: "add_to_cart_full", ecommerce: { currency: "USD", value: 120.3, items: [{ item_id: "11", item_name: "Vial A", item_category: "Peptides", item_variant: "5 mg", sku: "A5", price: 40.1, quantity: 3 }] } },
      { ecommerce: null },
      { event: "add_to_cart_full", ecommerce: { currency: "USD", value: 14.4, items: [{ item_id: "20", item_name: "Water", sku: "20", price: 14.4, quantity: 1 }] } },
    ]);
  } finally {
    setTrackCatalog([]);
    delete globalThis.window;
  }
});
