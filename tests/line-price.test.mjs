import { test } from "node:test";
import assert from "node:assert/strict";
import { priceLine } from "../src/data/line-price.js";
import { TIERS } from "../src/data/pricing.js";

const vial = { category: "glps", sizes: [{}] };
const line = (quantity, unit, extra = {}) =>
  priceLine({ product: vial, quantity, charged: { unit, subtotal: Math.round(unit * quantity * 100) / 100 }, listPrice: 62.71, ...extra });

test("10 vials: the 40% WooCommerce took off is not taken off again (Devin, 22 Dec 2026)", () => {
  assert.deepEqual(line(10, 37.63), { unit: 62.71, total: 376.3, memberSaved: 0 });
});

test("the cart shows what WooCommerce charges on every deal", () => {
  for (const tier of TIERS) {
    const unit = Math.round(((62.71 * (1 - tier.percent / 100) * (tier.min - tier.free)) / tier.min) * 100) / 100;
    assert.equal(line(tier.min, unit).total, Math.round(unit * tier.min * 100) / 100, tier.label);
    assert.equal(line(tier.min, unit).unit, 62.71, tier.label);
    // A member has the same bulk price, without the 20%.
    if (tier.min > 1) assert.equal(line(tier.min, unit, { withMembership: true }).memberSaved, 0, tier.label);
  }
});

test("no deal is invented: a line WooCommerce charges in full is shown in full", () => {
  assert.equal(line(10, 62.71).total, 627.1);
  // The catalogue's saved price can be older than the cart's.
  assert.equal(line(10, 36, { listPrice: 62.71 }).total, 360);
  assert.equal(line(10, 37.63, { listPrice: null }).total, 376.3);
});

test("a member's 20% on a line without a deal has its own row", () => {
  const member = line(1, 50.17);
  assert.equal(member.total, 62.71);
  assert.ok(Math.abs(member.memberSaved - 12.54) < 0.011);
});
