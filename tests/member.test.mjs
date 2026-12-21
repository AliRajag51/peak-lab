import test from "node:test";
import assert from "node:assert/strict";
import { beforeMemberDiscount, memberPrice, memberPrices } from "../src/data/member.js";

test("member prices match the live WordPress product page (BPC-157)", () => {
  assert.equal(memberPrice(29.73), 23.78);
  assert.equal(memberPrice(48.58), 38.86);
  assert.deepEqual(memberPrices([{ price: 29.73 }, { price: 48.58 }]), [23.78, 38.86]);
  assert.equal(memberPrices([{ price: null }]), null);
});

test("membership in the cart: WooCommerce's 20% is shown once, never taken again", () => {
  // WooCommerce sells 2 × $29.73 as 2 × $23.784 = $47.57.
  const line = beforeMemberDiscount({ unitPrice: 23.78, subtotal: 47.57, quantity: 2, listPrice: 29.73, withMembership: true });
  assert.equal(line.unit, 29.73);
  assert.equal(line.subtotal, 59.46);
  assert.equal(Math.round(line.subtotal * (1 - line.rate) * 100) / 100, 47.57);
});

test("no cent is lost to rounding on any price", () => {
  for (let p = 1; p < 300; p += 0.37) {
    const list = Math.round(p * 100) / 100;
    for (const quantity of [1, 2, 4, 7]) {
      const unitPrice = Math.round(list * 0.8 * 100) / 100;
      const subtotal = Math.round(list * 0.8 * quantity * 100) / 100;
      const line = beforeMemberDiscount({ unitPrice, subtotal, quantity, listPrice: list, withMembership: true });
      assert.equal(line.unit, list);
      assert.equal(line.subtotal, Math.round(list * quantity * 100) / 100);
    }
  }
});

test("an active member's prices are recognised without a membership in the cart", () => {
  const line = beforeMemberDiscount({ unitPrice: 38.86, subtotal: 38.86, listPrice: 48.58 });
  assert.equal(line.rate, 0.2);
  assert.equal(line.unit, 48.58);
});

test("no member discount: the line is left exactly as WooCommerce sent it", () => {
  assert.deepEqual(beforeMemberDiscount({ unitPrice: 29.73, subtotal: 59.46, listPrice: 29.73 }), { unit: 29.73, subtotal: 59.46, rate: 0 });
  // If WooCommerce ever stops discounting, none is promised.
  assert.equal(beforeMemberDiscount({ unitPrice: 29.73, subtotal: 29.73, listPrice: 29.73, withMembership: true }).rate, 0);
});

test("unknown catalogue price: a membership in the cart still means 20% is off", () => {
  assert.deepEqual(beforeMemberDiscount({ unitPrice: 80, subtotal: 160, quantity: 2, withMembership: true }), { unit: 100, subtotal: 200, rate: 0.2 });
});
