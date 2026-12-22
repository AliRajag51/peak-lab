import test from "node:test";
import assert from "node:assert/strict";
import { mapCatalog } from "../src/lib/catalog/map.js";
import { HOME_HIDDEN_SLUGS, REPLACED_SLUGS } from "../src/data/merchandising.js";

const product = (id, slug) => ({ id, slug, name: slug, type: "simple", categories: [], images: [], prices: { price: "1000", currency_minor_unit: 2 } });
const EXTRA = "bacteriostatic-water-with-9-benzyl-alcohol-30ml";

test("the extra 30 mL BAC water gives way to the 3 / 10 / 30 mL product", () => {
  const { products, legacy } = mapCatalog({ products: [product(1, EXTRA), product(2, "bacteriostatic-water"), product(3, "bpc-157")] }, { replaced: REPLACED_SLUGS });
  assert.deepEqual(products.map((p) => p.id), ["bacteriostatic-water", "bpc-157"]);
  assert.equal(legacy[EXTRA], "bacteriostatic-water");
});

test("it stays when the product standing in for it is not there", () => {
  const { products, legacy } = mapCatalog({ products: [product(1, EXTRA)] }, { replaced: REPLACED_SLUGS });
  assert.deepEqual(products.map((p) => p.id), [EXTRA]);
  assert.equal(legacy[EXTRA], undefined);
});

test("HGH is off the home page list only", () => {
  assert.ok(HOME_HIDDEN_SLUGS.includes("hgh-191aa"));
  assert.ok(!Object.hasOwn(REPLACED_SLUGS, "hgh-191aa"));
});
