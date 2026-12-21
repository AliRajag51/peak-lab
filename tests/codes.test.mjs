import test from "node:test";
import assert from "node:assert/strict";
import { codesOnCart, isBulkPriced } from "../src/data/codes.js";

const vial = { category: "peptides" };
const kit = { category: "kits", volume: false };
const spray = { category: "sprays", volume: false };
const winter = (discount) => ({ code: "winter20", type: "percent", discount });

test("bulk priced: 3 or more of a vial, and every 10-vial kit", () => {
  assert.equal(isBulkPriced(vial, 2), false);
  for (const quantity of [3, 5, 10]) assert.equal(isBulkPriced(vial, quantity), true);
  assert.equal(isBulkPriced(kit, 1), true);
  assert.equal(isBulkPriced(spray, 10), false);
});

test("10 vials: WINTER20 takes nothing off", () => {
  const { coupons, held } = codesOnCart([{ product: vial, quantity: 10, code: 200 }], [winter(200)]);
  assert.equal(held, 200);
  assert.equal(coupons[0].discount, 0);
});

test("a mixed cart: the code still works on the line without bulk pricing", () => {
  const lines = [{ product: vial, quantity: 10, code: 200 }, { product: vial, quantity: 2, code: 12.5 }];
  const { coupons, held } = codesOnCart(lines, [winter(212.5)]);
  assert.equal(held, 200);
  assert.equal(coupons[0].discount, 12.5);
});

test("no bulk pricing, or WooCommerce already applies the rule: nothing changes", () => {
  assert.equal(codesOnCart([{ product: vial, quantity: 2, code: 10 }], [winter(10)]).held, 0);
  const applied = codesOnCart([{ product: vial, quantity: 10, code: 0 }, { product: vial, quantity: 1, code: 5 }], [winter(5)]);
  assert.equal(applied.held, 0);
  assert.equal(applied.coupons[0].discount, 5);
});

test("credit a customer was given stays on bulk pricing", () => {
  const credit = { code: "credit15", type: "fixed_cart", discount: 15 };
  assert.deepEqual(codesOnCart([{ product: vial, quantity: 10, code: 15 }], [credit]), { coupons: [credit], held: 0 });
});
