// The announcement the live store shows in its header (Woodmart header text on
// https://peaklabpeptides.com/, read 2026-12-20). The code itself is a WooCommerce
// coupon: WooCommerce checks and applies it in the cart and at checkout, so the
// storefront never works out its value.
export const PROMO = {
  code: "WINTER20",
  tag: "Winter Sale",
  offer: "an extra 20% off sale price",
  source: "https://peaklabpeptides.com/ header, 2026-12-20",
};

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
