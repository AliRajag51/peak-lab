// Order rewards, by the product total after volume pricing. The client's
// round-2 notes add the $450 and $800 steps to the $200 free shipping.
export const REWARDS = [
  { at: 200, key: "shipping", title: "free 2-Day shipping", label: "Free shipping" },
  { at: 450, key: "bac", title: "a free 30 mL BAC water", label: "Free BAC water" },
  { at: 800, key: "next-day", title: "free next business day shipping", label: "Free next-day" },
];

export const FREE_SHIPPING = REWARDS[0].at;
export const FREE_GIFT = { product: "bac-water", size: "30 ml", at: REWARDS[1].at };

export const earned = (goods) => REWARDS.filter((reward) => goods >= reward.at);
export const nextReward = (goods) => REWARDS.find((reward) => goods < reward.at) || null;

export const shippingFor = (goods) =>
  goods >= REWARDS[2].at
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
