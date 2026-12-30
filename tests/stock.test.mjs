import test from "node:test";
import assert from "node:assert/strict";
import { canBuy, hasPrice } from "../src/data/stock.js";

test("a size that is sold out or not priced yet cannot be bought", () => {
  assert.equal(canBuy({ price: 56.55, inStock: true }), true);
  assert.equal(canBuy({ price: 56.55, inStock: false }), false);
  assert.equal(canBuy({ price: 0, inStock: true }), false);
  assert.equal(canBuy({ price: null, inStock: true }), false);
  assert.equal(hasPrice({ price: 0 }), false);
});
