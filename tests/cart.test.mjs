import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeCart, slugFromPermalink, EMPTY_CART } from "../src/lib/wp/cart.js";

// A trimmed Store API /cart answer (minor units, as WooCommerce sends them).
const storeCart = {
  items_count: 3,
  items: [
    {
      key: "abc",
      id: 65999,
      name: "GLP-4 Eloralintide",
      sku: "EL10",
      quantity: 2,
      permalink: "https://peaklabpeptides.com/products/glp-4-eloralintide/",
      variation: [{ attribute: "Size", value: "10MG" }],
      images: [{ thumbnail: "https://peaklabpeptides.com/wp-content/uploads/2026/12/x-600x600.png" }],
      quantity_limits: { maximum: 5, editable: true },
      prices: { price: "16275", regular_price: "23250", currency_minor_unit: 2 },
      totals: { line_subtotal: "32550", line_total: "30000" },
    },
    {
      key: "def",
      id: 31169,
      name: "Bacteriostatic Water &amp; Kit",
      quantity: 1,
      permalink: "https://peaklabpeptides.com/products/bac-water/",
      prices: { price: "0", regular_price: "1200", currency_minor_unit: 2 },
      totals: { line_subtotal: "0", line_total: "0" },
    },
  ],
  coupons: [{ code: "save10", totals: { total_discount: "2550" } }],
  fees: [{ key: "route", name: "Shipping Protection", totals: { total: "295" } }],
  needs_shipping: true,
  totals: {
    total_items: "32550",
    total_discount: "2550",
    total_shipping: "0",
    total_tax: "0",
    total_price: "30295",
    currency_code: "USD",
    currency_minor_unit: 2,
  },
};

test("normalizeCart only converts WooCommerce's minor units", () => {
  const cart = normalizeCart(storeCart);
  assert.equal(cart.itemCount, 2); // the free gift is not counted
  assert.equal(cart.subtotal, 325.5);
  assert.equal(cart.discount, 25.5);
  assert.equal(cart.shipping, 0);
  assert.equal(cart.total, 302.95);
  assert.deepEqual(cart.coupons, [{ code: "save10", type: "percent", discount: 25.5 }]);
  assert.deepEqual(cart.fees, [{ key: "route", name: "Shipping Protection", amount: 2.95 }]);
  const [line, free] = cart.items;
  assert.equal(line.unitPrice, 162.75);
  assert.equal(line.regularPrice, 232.5);
  assert.equal(line.lineTotal, 300);
  assert.equal(line.wasTotal, 465);
  assert.equal(line.variantLabel, "10 mg");
  assert.equal(line.slug, "glp-4-eloralintide");
  assert.equal(line.maxStock, 5);
  assert.match(line.image, /^\/_next\/image\?url=/);
  assert.equal(free.free, true);
  assert.equal(free.name, "Bacteriostatic Water & Kit");
});

test("a line a credit covers in full is not a free gift", () => {
  const [line] = storeCart.items;
  const cart = normalizeCart({ ...storeCart, items: [{ ...line, totals: { line_subtotal: "32550", line_total: "0" } }] });
  assert.equal(cart.items[0].free, false);
  assert.equal(cart.itemCount, 2);
});

test("unknown shipping stays unknown, never zero", () => {
  const cart = normalizeCart({ ...storeCart, totals: { ...storeCart.totals, total_shipping: null } });
  assert.equal(cart.shipping, null);
});

test("bad input gives an empty cart", () => {
  assert.deepEqual(normalizeCart(null), { ...EMPTY_CART });
  assert.deepEqual(normalizeCart([]), { ...EMPTY_CART });
});

test("slugs come from Peak Lab /products/ and storefront /product/ permalinks", () => {
  assert.equal(slugFromPermalink("https://peaklabpeptides.com/products/bpc-157-10mg/"), "bpc-157-10mg");
  assert.equal(slugFromPermalink("/product/bpc-157-10mg"), "bpc-157-10mg");
  assert.equal(slugFromPermalink("https://peaklabpeptides.com/shop/"), null);
});
