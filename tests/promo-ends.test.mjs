import { test } from "node:test";
import assert from "node:assert/strict";
import { promoEnds } from "../src/data/promos.js";

const promo = { code: "WINTER20", ends: "2026-12-31T08:00:00Z" };
const at = (time) => Date.parse(time);

test("the bar ends when the coupon ends in WooCommerce", () => {
  assert.equal(promoEnds({ code: "winter20", active: true, ends: "2027-01-05T08:00:00Z" }, promo), at("2027-01-05T08:00:00Z"));
});

test("an ended, deleted or unpublished coupon is over now", () => {
  assert.equal(promoEnds({ code: "WINTER20", active: false, ends: "2026-12-31T08:00:00Z" }, promo), 0);
  assert.equal(promoEnds({ code: "WINTER20", active: false, ends: null }, promo), 0);
});

test("a coupon without an end date stays up", () => {
  assert.ok(promoEnds({ code: "WINTER20", active: true, ends: null }, promo) > at("2100-01-01T00:00:00Z"));
});

test("without an answer about this code the date in the storefront counts, and without one it is over", () => {
  for (const answer of [null, {}, { code: "OTHER", active: true, ends: null }]) assert.equal(promoEnds(answer, promo), at(promo.ends));
  assert.equal(promoEnds(null, { code: "WINTER20" }), 0);
});
