import test from "node:test";
import assert from "node:assert/strict";
import { giftState, sameGifts, toggleGift } from "../src/lib/gift-tiers.js";
import { normalizeCart } from "../src/lib/wp/cart.js";

const level = (min, pick, spend, chosen = [], earned = spend >= min) => ({ min, pick, reached: spend >= min, earned, chosen, gifts: [] });

test("without the offer there is nothing to show", () => {
  assert.equal(giftState(null), null);
  assert.equal(giftState({ levels: [] }), null);
});

test("below the first level: what is missing", () => {
  const state = giftState({ spend: 199.55, levels: [level(250, 1, 199.55), level(500, 2, 199.55)] });
  assert.equal(state.open, 0);
  assert.equal(state.toNext, 50.45);
});

test("at $500 only that level counts, with what is still to choose", () => {
  const state = giftState({ spend: 517, levels: [level(250, 1, 517, [], false), level(500, 2, 517, [9]), level(750, 3, 517)] });
  assert.equal(state.allowed, 2);
  assert.equal(state.open, 1);
  assert.equal(state.next.min, 750);
});

test("choosing", () => {
  assert.deepEqual(toggleGift({ pick: 1 }, [4], 5), [5]);
  assert.deepEqual(toggleGift({ pick: 2 }, [4, 5], 6), [4, 5]);
  assert.deepEqual(toggleGift({ pick: 2 }, [4, 5], 4), [5]);
  assert.ok(sameGifts([1, 2], [2, 1]));
  assert.ok(!sameGifts([1], [2]));
});

test("a chosen gift is not a product line: not counted, not priced, not mixed up with the free BAC water", () => {
  const line = (id, price, gift) => ({
    key: `k${id}${gift || ""}`, id, name: "Semax", quantity: 1, permalink: "https://x.test/products/semax/",
    prices: { price, regular_price: "4000", currency_minor_unit: 2 },
    totals: { line_subtotal: price, line_total: price, currency_minor_unit: 2 },
    extensions: gift ? { "gift-tiers": { level: gift } } : {},
  });
  const cart = normalizeCart({
    items: [line(7, "4000"), line(7, "0", 250), line(8, "0")],
    totals: { total_items: "4000", total_price: "4000", currency_minor_unit: 2 },
    extensions: { "gift-tiers": { active: true, spend: 300, levels: [{ min: 250, pick: 1, reached: true, earned: true, chosen: [7], gifts: [] }] } },
  });
  assert.deepEqual(cart.items.map((item) => [item.id, item.free]), [[7, false], [8, true]]);
  assert.equal(cart.itemCount, 1);
  assert.deepEqual(cart.chosenGifts.map((gift) => [gift.id, gift.level]), [[7, 250]]);
  assert.equal(cart.giftTiers.levels.length, 1);
  assert.equal(normalizeCart({ items: [], extensions: { "gift-tiers": { active: false } } }).giftTiers, null);
});
