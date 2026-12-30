import { hasVolume, lineTotal, tierFor } from "./pricing.js";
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
 * unit         the price of one before the bulk deal or the member discount
 * total        the line, before the member discount (which has a row of its own)
 * memberSaved  the member discount in it: 20%, or 10% off the bulk price on a bulk line
 * memberBulk   it is the 10%
 */
export function priceLine({ product, quantity, charged, listPrice = null, withMembership = false }) {
  const volume = product.sizes?.length > 0 && hasVolume(product);
  const onDeal = volume && tierFor(quantity).min > 1 && listPrice != null && charged.unit < listPrice - 0.004;
  if (onDeal) {
    // A member's extra 10% is told from the price WooCommerce charged, never assumed.
    const forMember = Math.abs(charged.unit - lineTotal(product, listPrice, quantity, true) / quantity) < 0.006;
    if (!forMember) return { unit: listPrice, total: charged.subtotal, memberSaved: 0 };
    const total = lineTotal(product, listPrice, quantity);
    return { unit: listPrice, total, memberSaved: Math.round((total - charged.subtotal) * 100) / 100, memberBulk: true };
  }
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
