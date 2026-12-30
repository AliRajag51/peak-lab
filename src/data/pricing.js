// Volume pricing the client asked for: a tier holds from its `min` until the next
// one begins, and a free vial is spread across the line.
//
// WooCommerce charges the same tiers (Peak Lab Deals). These are for product pages
// and cards, before anything is in the cart; the cart shows WooCommerce's own
// amounts (see line-price.js).
export const TIERS = [
  { min: 1, percent: 0, free: 0, label: "1 vial", saving: "", flag: "" },
  { min: 3, percent: 15, free: 0, label: "3 vials", saving: "15% off", flag: "Most popular" },
  { min: 5, percent: 0, free: 1, label: "5 vials", saving: "1 free", flag: "Best value" },
  { min: 10, percent: 40, free: 0, label: "10+ vials", saving: "40% off", flag: "Volume pricing" },
];
export const VOLUME_TIERS = TIERS.length > 1;

// Members pay this much less. WooCommerce already takes it off (see member.js).
export const MEMBER_DISCOUNT = 0.2;
// On a bulk line members get this much off the bulk price instead (Peak Lab Deals 1.2.0, client, 31 Dec 2026).
export const MEMBER_BULK_DISCOUNT = 0.1;

export const tierFor = (quantity) =>
  TIERS.findLast((tier) => quantity >= tier.min) || TIERS[0];

// Volume tiers are for vials; atomizers and cases sell at their listed price.
export const hasVolume = (product) =>
  product.category !== "sprays" && product.volume !== false;

// Each unit is rounded to the cent before multiplying, the way WooCommerce charges.
export const lineTotal = (product, unit, quantity, member = false) => {
  const tier = hasVolume(product) ? tierFor(quantity) : TIERS[0];
  const off = !member ? 0 : tier.min > 1 ? MEMBER_BULK_DISCOUNT : MEMBER_DISCOUNT;
  const exact = ((unit * (1 - tier.percent / 100) * (quantity - tier.free)) / quantity) * (1 - off) * 100;
  // Half a cent goes up, as in PHP: 12.325 is 12.33, though the computer holds it as 12.32499….
  const each = Math.round(Number(exact.toFixed(6))) / 100;
  return Math.round(each * quantity * 100) / 100;
};

// The next tier worth nudging toward, or null at the top.
export const nextTier = (product, quantity) =>
  hasVolume(product) ? TIERS.find((tier) => tier.min > quantity) || null : null;

export const savePercent = (variant) =>
  variant.was > variant.price
    ? Math.floor((1 - variant.price / variant.was) * 100)
    : 0;
