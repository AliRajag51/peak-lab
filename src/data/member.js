import { MEMBER_DISCOUNT } from "./pricing.js";

/*
 * The 20% member discount, as WordPress applies it (Woodmart functions.php,
 * plp_set_member_cart_prices, read 2026-12-22):
 *  - a membership in the cart takes 20% off every other line at once;
 *  - a signed-in active member gets the same 20% on every order;
 *  - it stacks on sale prices and promo codes; memberships are never discounted.
 *
 * WooCommerce sends those lines with the 20% ALREADY taken off. The storefront
 * shows it on its own row, so it works back to the price before the discount and
 * never takes the 20% off a second time.
 */

const cents = (value) => Math.round(value * 100) / 100;
const near = (a, b) => Math.abs(a - b) < 0.015;

/** What a member pays for something priced at `price`. */
export const memberPrice = (price) => (price == null ? null : cents(price * (1 - MEMBER_DISCOUNT)));

/** "Member price" for a product: one figure, or the range across its sizes. */
export function memberPrices(sizes = []) {
  const prices = sizes.map((size) => memberPrice(size?.price)).filter((price) => price > 0);
  return prices.length ? [Math.min(...prices), Math.max(...prices)] : null;
}

/*
 * One WooCommerce cart line, before the member discount.
 *   unitPrice, subtotal  as WooCommerce sent them
 *   listPrice            the catalogue price of the same size, when known
 *   withMembership       a membership is in the same cart
 * Returns { unit, subtotal, rate }: rate is what WooCommerce took off (0 or 0.2).
 */
export function beforeMemberDiscount({ unitPrice, subtotal, quantity = 1, listPrice = null, withMembership = false }) {
  const discounted = listPrice != null && near(unitPrice, memberPrice(listPrice));
  const untouched = listPrice != null && near(unitPrice, listPrice);
  const rate = discounted || (withMembership && !untouched) ? MEMBER_DISCOUNT : 0;
  if (!rate) return { unit: unitPrice, subtotal, rate };
  const unit = discounted ? listPrice : cents(unitPrice / (1 - rate));
  // unit × quantity, unless something else also changed the line's total.
  const plain = cents(unit * quantity);
  const worked = cents(subtotal / (1 - rate));
  return { unit, subtotal: Math.abs(plain - worked) <= 0.01 * quantity + 0.01 ? plain : worked, rate };
}
