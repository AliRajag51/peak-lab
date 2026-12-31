// The announcement the live store shows in its header (Woodmart header text on
// https://peaklabpeptides.com/, read 2026-12-20). The code itself is a WooCommerce
// coupon: WooCommerce checks and applies it in the cart and at checkout, so the
// storefront never works out its value.
export const PROMO = {
  code: "WINTER20",
  tag: "Winter Sale",
  offer: "an extra 20% off sale price",
  source: "https://peaklabpeptides.com/ header, 2026-12-20",
  // When the coupon ends, midnight in Los Angeles. Used only while WordPress does not say (src/lib/wp/promo.js).
  ends: "2026-12-31T08:00:00Z",
};

/*
 * When the announcement goes away by itself, in milliseconds: the end of the coupon in WooCommerce, so a longer or
 * shorter sale needs no change here. 0: it is over now (ended, deleted or unpublished). A coupon without an end date
 * stays up.
 * answer  what WordPress says about the code it advertises, { code, active, ends }, or null
 */
export function promoEnds(answer, promo = PROMO) {
  const known = typeof answer?.active === "boolean" && String(answer.code).toUpperCase() === promo.code.toUpperCase();
  if (!known) return Date.parse(promo.ends) || 0;
  if (!answer.active) return 0;
  return answer.ends ? Date.parse(answer.ends) || 0 : Number.MAX_SAFE_INTEGER;
}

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
