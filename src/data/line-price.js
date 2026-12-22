import { hasVolume, tierFor } from "./pricing.js";
import { beforeMemberDiscount } from "./member.js";

/*
 * What a cart line costs, as shown in the drawer, the cart page and the summary.
 *
 * WooCommerce prices the cart, bulk deals included (Peak Lab Deals), and that is
 * what the checkout charges. So its amount is shown as it is: the storefront
 * never takes a bulk discount off itself. It did until 22 Dec 2026, and 10 vials
 * at $376.30 showed as $225.80, the 40% taken off twice.
 *
 * charged    { unit, subtotal } from WooCommerce, before codes
 * listPrice  the price of one vial in the catalogue, or null
 *
 * unit         the price of one before the bulk deal or the member 20%
 * total        the line, before the member 20% (which has a row of its own)
 * memberSaved  the member 20% in it
 */
export function priceLine({ product, quantity, charged, listPrice = null, withMembership = false }) {
  const volume = product.sizes?.length > 0 && hasVolume(product);
  const onDeal = volume && tierFor(quantity).min > 1 && listPrice != null && charged.unit < listPrice - 0.004;
  // A bulk line has the bulk price only, also for a member (22 Dec 2026).
  if (onDeal) return { unit: listPrice, total: charged.subtotal, memberSaved: 0 };
  if (product.category === "membership") return { unit: charged.unit, total: charged.subtotal, memberSaved: 0 };

  const list = beforeMemberDiscount({
    unitPrice: charged.unit,
    subtotal: charged.subtotal,
    quantity,
    listPrice,
    withMembership,
  });
  return {
    unit: list.unit,
    total: list.subtotal,
    memberSaved: list.rate ? Math.max(0, list.subtotal - charged.subtotal) : 0,
  };
}
