import { money } from "./products";

// Promo codes the front end knows about until the store's coupons are connected.
// `min` is the order value (products, after volume savings) the code needs.
export const PROMO = { code: "CYBER5378", amount: 53.78, min: 180 };
const PROMOS = [PROMO];

// A code copied from the announcement bar waits here for the checkout field.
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

// Returns { code, amount } when the code applies, or { error } saying why not.
export function checkPromo(input, goods) {
  const code = input.trim().toUpperCase();
  if (!code) return { error: "Enter a promo code." };
  const promo = PROMOS.find((item) => item.code === code);
  if (!promo) return { error: `${code} isn't a valid promo code.` };
  if (goods < promo.min)
    return {
      error: `${code} needs an order of ${money(promo.min)} or more. Add ${money(promo.min - goods)} to use it.`,
    };
  return { code: promo.code, amount: promo.amount };
}
