import { test } from "node:test";
import assert from "node:assert/strict";
import { productOfItem } from "../src/data/order-products.js";

const list = [["glp-3", "GLP-3R"], ["glp-3-research-atomizer", "GLP-3 Research Atomizer"], ["bpc-157", "BPC-157"], ["wolverine", "BPC-157, TB-500"]]
  .map(([id, name]) => ({ id, name }));
const idOf = (name) => productOfItem(name, list)?.id ?? null;

test("orders from before and after the rename both find the product", () => {
  assert.equal(idOf("GLP-3 - 5mg"), "glp-3");
  assert.equal(idOf("GLP-3R - 5mg"), "glp-3");
});

test("the longest name wins, and an unknown item finds nothing", () => {
  assert.equal(idOf("GLP-3 Research Atomizer - 10mg"), "glp-3-research-atomizer");
  assert.equal(idOf("BPC-157, TB-500 - 10mg"), "wolverine");
  assert.equal(idOf("BPC-157 - 10mg"), "bpc-157");
  assert.equal(idOf("Semax"), null);
  assert.equal(idOf(undefined), null);
});
