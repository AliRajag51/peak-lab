// The announcement the live store shows in its header (Woodmart header text on
// https://peaklabpeptides.com/, read 2026-12-20). The code itself is a WooCommerce
// coupon: WooCommerce checks and applies it in the cart and at checkout, so the
// storefront never works out its value.
export const PROMO = {
  code: "WINTER20",
  tag: "Winter Sale",
  offer: "an extra 20% off sale price",
  // For the Deals page: what the code takes off a sale price, and the moment WooCommerce
  // stops it (midnight Pacific at the end of December 30, 2026).
  percent: 20,
  ends: "2026-12-31T08:00:00Z",
  endsText: "December 30, 2026 at 11:59 p.m. PT",
  endsDay: "December 30, 2026",
  source: "https://peaklabpeptides.com/ header, 2026-12-20",
};

export const promoLive = (now, promo = PROMO) => now < Date.parse(promo.ends);

/** Days, hours, minutes and seconds left on the code; all 0 once it has ended. */
export function promoTimeLeft(now, promo = PROMO) {
  const left = Math.max(0, Math.floor((Date.parse(promo.ends) - now) / 1000));
  return { days: Math.floor(left / 86400), hours: Math.floor(left / 3600) % 24, minutes: Math.floor(left / 60) % 60, seconds: left % 60 };
}

/** About what one vial costs with the code. An estimate: WooCommerce works out the real amount in the cart. */
export const withPromo = (price, promo = PROMO) => Math.round(price * (100 - promo.percent)) / 100;

// A code copied from the announcement bar waits here for the cart's coupon field.
const COPIED = "peak-promo-copied";
export const rememberCopied = (code) => {
  try {
    sessionStorage.setItem(COPIED, code);
  } catch {
    // Storage blocked: the shopper can still paste the code.
  }
};
export const copiedCode = () => {
  try {
    return sessionStorage.getItem(COPIED) || "";
  } catch {
    return "";
  }
};
