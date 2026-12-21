// Quantity pricing. Peak Lab's WooCommerce store has no quantity tiers (checked on
// the live product page, 2026-12-20): every vial costs its WooCommerce price, and
// bulk buyers get the separate 10-vial kit products instead. One tier is kept so
// the helpers below still work; the 1/3/5/10 picker hides itself.
export const TIERS = [
  { min: 1, percent: 0, free: 0, label: "1 vial", saving: "", flag: "" },
];
export const VOLUME_TIERS = TIERS.length > 1;

export const tierFor = (quantity) =>
  TIERS.findLast((tier) => quantity >= tier.min) || TIERS[0];

// Volume tiers are for vials; atomizers and cases sell at their listed price.
export const hasVolume = (product) =>
  product.category !== "sprays" && product.volume !== false;

// Each unit is rounded to the cent before multiplying, the way WooCommerce charges.
export const lineTotal = (product, unit, quantity) => {
  const tier = hasVolume(product) ? tierFor(quantity) : TIERS[0];
  const each =
    Math.round(
      ((unit * (1 - tier.percent / 100) * (quantity - tier.free)) / quantity) * 100
    ) / 100;
  return Math.round(each * quantity * 100) / 100;
};

// The next tier worth nudging toward, or null at the top.
export const nextTier = (product, quantity) =>
  hasVolume(product) ? TIERS.find((tier) => tier.min > quantity) || null : null;

export const savePercent = (variant) =>
  variant.was > variant.price
    ? Math.floor((1 - variant.price / variant.was) * 100)
    : 0;
