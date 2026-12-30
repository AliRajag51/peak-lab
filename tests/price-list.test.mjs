import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PRICE_LIST, priceRows, vialQuote } from "../src/data/price-list.js";

const product = (id, sizes, more = {}) => ({ id, category: "peptides", image: "/x.webp", sizes, ...more });
const store = (price) => (slug) =>
  slug === "bpc-157" ? product(slug, [{ size: "10 mg", price: 48.58, variationId: 2 }, { size: "5 mg", price, variationId: 1 }]) : undefined;

test("the price list shows WooCommerce's sizes and prices, smallest first", () => {
  const rows = priceRows(store(29.73));
  assert.deepEqual(rows.map((row) => [row.size, row.price, row.member]), [["5 mg", 29.73, 23.78], ["10 mg", 48.58, 38.86]]);
  // A new price in WooCommerce is the new price here; products the store does not have are left out.
  assert.equal(priceRows(store(35))[0].price, 35);
  assert.equal(priceRows(() => undefined).length, 0);
});

test("the calculator charges what Peak Lab Deals charges", () => {
  const [row] = priceRows(store(29.73));
  assert.deepEqual(vialQuote(row, 2).member, { each: 23.78, total: 47.56 });
  assert.deepEqual([vialQuote(row, 3).each, vialQuote(row, 3).total], [25.27, 75.81]);
  assert.deepEqual(vialQuote(row, 3).member, { each: 22.74, total: 68.22 }); // 10% off the bulk price
  assert.deepEqual(vialQuote(row, 10).member, { each: 16.05, total: 160.5 });
  assert.equal(vialQuote(row, 5).each, 23.78); // 1 of 5 free
  assert.equal(vialQuote(row, 9).each, 26.43); // 1 of 9 free, not 20% off
  assert.equal(vialQuote(row, 10).total, 178.4);
});

test("no product or plan price is written into the page", () => {
  const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8");
  const page = read("screens/PricingPage.jsx") + read("data/price-list.js");
  // The only dollar figures: the client's average member saving.
  assert.deepEqual([...new Set(page.match(/\$\d[\d,.]*\d/g))].sort(), ["$132", "$132.11"]);
  assert.equal(PRICE_LIST.flat().some((part) => typeof part === "number"), false);
});
