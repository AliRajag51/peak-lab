/*
 * Spend an amount, choose free gifts (the Gift Tiers plugin in WordPress, which holds the levels, the lists and the
 * rules). WooCommerce sends the levels with the cart; this only sums up what the cart says about them.
 *
 *   levels: [{ min, pick, reached, earned, chosen: [ids], gifts: [{ id, name, size, image, price }] }]
 */
export function giftState(tiers) {
  const levels = tiers?.levels || [];
  if (!levels.length) return null;
  const earned = levels.filter((level) => level.earned);
  const next = levels.find((level) => !level.reached) || null;
  return {
    levels,
    addsUp: Boolean(tiers.addsUp),
    earned,
    // gifts the order gives, and how many of them are still to choose
    allowed: earned.reduce((sum, level) => sum + level.pick, 0),
    open: earned.reduce((sum, level) => sum + Math.max(0, level.pick - level.chosen.length), 0),
    next,
    toNext: next ? Math.round((next.min - tiers.spend) * 100) / 100 : 0,
  };
}

/** The gifts picked after a press: again takes it out; with one to choose the new one replaces the old. */
export function toggleGift(level, picked, id) {
  if (picked.includes(id)) return picked.filter((item) => item !== id);
  if (level.pick === 1) return [id];
  return picked.length < level.pick ? [...picked, id] : picked;
}

export const sameGifts = (a, b) => a.length === b.length && a.every((id) => b.includes(id));

export const giftCount = (n) => `${n} free ${n === 1 ? "gift" : "gifts"}`;
