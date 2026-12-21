// Order rewards, by the product total after volume pricing. The client's round-2
// notes add the $450 and $800 steps to the $200 free shipping. The $200 step is
// replaced by WooCommerce's own free-shipping rule when the server can read it.
// The $450 and $800 steps are STOREFRONT ONLY: WooCommerce does not have them yet
// (see pricing.js).
export let REWARDS = [
  { at: 200, key: "shipping", title: "free 2-Day shipping", label: "Free shipping" },
  { at: 450, key: "bac", title: "a free 30 mL BAC water", label: "Free 30 mL BAC" },
  { at: 800, key: "next-day", title: "free next business day shipping", label: "Free next-day" },
];

export let FREE_SHIPPING = REWARDS[0].at;
export const FREE_GIFT = { product: "bac-water", size: "30 ml", at: 450 };

/**
 * WooCommerce's free-shipping threshold (NVM /shipping-rule, read on the
 * server and passed with the catalogue) replaces the design's first step. The
 * later steps are the client's own reward tiers and stay as they are.
 */
export function setShippingRule(rule) {
  if (!rule?.enabled || !Number.isFinite(rule.minAmount) || rule.minAmount === REWARDS[0].at) return;
  REWARDS = [{ ...REWARDS[0], at: rule.minAmount }, ...REWARDS.slice(1)].sort((a, b) => a.at - b.at);
  FREE_SHIPPING = rule.minAmount;
}

export const earned = (goods) => REWARDS.filter((reward) => goods >= reward.at);
export const nextReward = (goods) => REWARDS.find((reward) => goods < reward.at) || null;

export const shippingFor = (goods) =>
  goods >= (REWARDS.find((reward) => reward.key === "next-day")?.at ?? Infinity)
    ? "Free next business day"
    : goods >= FREE_SHIPPING
      ? "Free 2-Day"
      : null;

// How far along the meter is. Each step takes an equal share of the track,
// so the first reward is not squeezed into a sliver.
export const meterProgress = (goods) => {
  let start = 0;
  for (const [index, reward] of REWARDS.entries()) {
    if (goods < reward.at)
      return ((index + (goods - start) / (reward.at - start)) / REWARDS.length) * 100;
    start = reward.at;
  }
  return 100;
};
