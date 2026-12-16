// Volume pricing. Same breakdown as Rivn: a tier holds from its `min` until the
// next one begins, and a free vial is spread across the line.
export const TIERS = [
  { min: 1, percent: 0, free: 0, label: "1 vial", saving: "", flag: "" },
  { min: 3, percent: 15, free: 0, label: "3 vials", saving: "15% off", flag: "Most popular" },
  { min: 5, percent: 0, free: 1, label: "5 vials", saving: "1 free", flag: "Best value" },
  { min: 10, percent: 40, free: 0, label: "10+ vials", saving: "40% off", flag: "Volume pricing" },
];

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
