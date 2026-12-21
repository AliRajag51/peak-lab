import { hasVolume, tierFor } from "./pricing.js";

/*
 * Codes do not stack with bulk pricing (Devin, 22 Dec 2026): a percentage or
 * per-item code such as WINTER20 takes nothing off a line that is already bulk
 * priced (3, 5 or 10 vials, or a 10-vial kit). It still works on the rest.
 * Fixed-amount codes are credit a customer was given, so they stay.
 *
 * WooCommerce charges this once integrations/wordpress/peak-lab-deals.php is
 * installed; it then sends no code discount on those lines and nothing is left
 * to take back here.
 */

const cents = (value) => Math.round(value * 100) / 100;
const FIXED_AMOUNT = "fixed_cart";

export const isBulkPriced = (product, quantity) =>
  product.category === "kits" || (hasVolume(product) && tierFor(quantity).min > 1);

/*
 * lines    [{ product, quantity, code }]: code is what WooCommerce's codes took off the line
 * coupons  WooCommerce's, each { code, type, discount }
 * Returns the codes with what they may still take off, and how much was held back.
 */
export function codesOnCart(lines, coupons = []) {
  const all = coupons.reduce((sum, coupon) => sum + coupon.discount, 0);
  const stacking = coupons.filter((coupon) => coupon.type !== FIXED_AMOUNT);
  const share = stacking.reduce((sum, coupon) => sum + coupon.discount, 0);
  if (!(all > 0) || !(share > 0)) return { coupons, held: 0 };

  const onBulk = lines
    .filter((line) => isBulkPriced(line.product, line.quantity))
    .reduce((sum, line) => sum + line.code, 0);
  const held = cents(Math.min(share, (onBulk * share) / all));
  if (!held) return { coupons, held: 0 };
  return {
    held,
    coupons: coupons.map((coupon) =>
      coupon.type === FIXED_AMOUNT ? coupon : { ...coupon, discount: cents(coupon.discount * (1 - held / share)) },
    ),
  };
}
