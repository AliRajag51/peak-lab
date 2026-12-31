import test from "node:test";
import assert from "node:assert/strict";
import { canBuy, hasPrice, notifyHref, backorderText, openingSize, shipDay, sizeNamed, stockState } from "../src/data/stock.js";
import { mapCatalog } from "../src/lib/catalog/map.js";

test("a size that is sold out or not priced yet cannot be bought", () => {
  assert.equal(canBuy({ price: 56.55, inStock: true }), true);
  assert.equal(canBuy({ price: 56.55, inStock: false }), false);
  assert.equal(canBuy({ price: 0, inStock: true }), false);
  assert.equal(canBuy({ price: null, inStock: true }), false);
  assert.equal(hasPrice({ price: 0 }), false);
});

test("the three stock options reach the size, and a silent backorder is sold as usual", () => {
  const product = (over) => ({
    id: 1, name: "X 10mg", slug: "x", type: "simple", categories: [], images: [],
    prices: { price: "5000", regular_price: "5000", currency_minor_unit: 2 }, is_purchasable: true, is_in_stock: true, ...over,
  });
  const size = (over) => mapCatalog({ products: [product(over)], variations: [] }).products[0].sizes[0];

  const testing = size({ is_in_stock: false, stock_availability: { text: "Out of stock, currently in testing", class: "out-of-stock wd-style-default pl-in-testing pl-notify" } });
  assert.equal(stockState(testing), "testing");
  assert.equal(testing.notify, true);

  const out = size({ is_in_stock: false, is_on_backorder: true, stock_availability: { text: "Out of stock", class: "out-of-stock" } });
  assert.equal(stockState(out), "out");
  assert.equal(canBuy(out), false);
  assert.equal(out.notify, undefined);

  const backorder = size({ is_on_backorder: true, stock_availability: { text: "Available on backorder", class: "available-on-backorder wd-style-default" } });
  assert.equal(stockState(backorder), "backorder");
  assert.equal(canBuy(backorder), true);

  assert.equal(shipDay(backorder), "");
  assert.equal(backorderText(backorder), "On backorder");

  const dated = size({ is_on_backorder: true, stock_availability: { text: "Available on backorder, expected to ship around January 15, 2027", class: "available-on-backorder pl-ships-2027-01-15" } });
  assert.equal(stockState(dated), "backorder");
  assert.equal(shipDay(dated), "January 15, 2027");
  assert.equal(backorderText(dated), "On backorder, ships around Jan 15");
  assert.equal(shipDay({ ...dated, inStock: false }), "");

  const silent = size({ is_on_backorder: true, stock_availability: { text: "", class: "available-on-backorder" } });
  assert.equal(stockState(silent), null);
  assert.equal(canBuy(silent), true);
});

test("a page opens on a size that can be bought, or on the one a link names", () => {
  const sizes = [{ size: "5 mg", price: 10, inStock: false }, { size: "10 mg", price: 20, inStock: true }];
  assert.equal(openingSize(sizes), 1);
  assert.equal(openingSize([sizes[0]]), 0);
  assert.equal(sizeNamed(sizes, "5MG"), 0);
  assert.equal(sizeNamed(sizes, "7mg"), -1);
  assert.equal(sizeNamed(sizes, null), -1);
  assert.equal(notifyHref({ url: "/product/x" }, sizes[0]), "/product/x?size=5mg#notify-me");
});
