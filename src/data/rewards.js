// Order rewards, by product total, as Peak Lab's WordPress Shipping Policy page
// states them (/shipping-delivery-policy/): free standard shipping from $200 and
// free 2-Day Air from $300. The $200 step is replaced by WooCommerce's own
// free-shipping rule when the server can read it. WooCommerce still prices the
// shipping in the cart and at checkout; these steps only drive the meter.
export let REWARDS = [
  { at: 200, key: "shipping", title: "free standard shipping", label: "Free shipping" },
  { at: 300, key: "two-day", title: "free 2-Day Air", label: "Free 2-Day Air" },
];

export let FREE_SHIPPING = REWARDS[0].at;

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
  goods >= (REWARDS.find((reward) => reward.key === "two-day")?.at ?? Infinity)
    ? "Free 2-Day Air"
    : goods >= FREE_SHIPPING
      ? "Free standard"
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
