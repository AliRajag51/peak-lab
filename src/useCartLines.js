import { useSite } from "./SiteContext";
import { findProduct } from "./data/products";
import { nextTier, tierFor, hasVolume } from "./data/pricing";
import { priceLine } from "./data/line-price";
import { codesOnCart } from "./data/codes";
import { comingFor, newArrivals } from "./lib/incoming";

/*
 * The cart as priced lines, in the shape the approved drawer, cart page and
 * order summary have always used. Lines, quantities and prices are
 * WooCommerce's (via /api/cart and src/lib/wp/cart.js normalizeCart), bulk
 * deals and the member discount included: see src/data/line-price.js.
 *
 *   total   what WooCommerce charges for the line, before codes and the member 20%
 *   full    the price of one × quantity, before the bulk deal
 *   gift    the $0 line WooCommerce added: the free BAC water from $450 (Peak Lab Deals)
 *   arriving  products on their way into the cart: a name and a picture, never a price
 *   memberSaved  the 20% (10% on bulk lines) WooCommerce takes off for members (membership in the
 *           cart, or an active member), shown as its own row. Line prices are
 *           shown before it.
 */
export default function useCartLines() {
  const { cart, edits = {}, incoming = [] } = useSite();

  const lines = [];
  let gift = null;
  let memberTotal = 0;
  const withMembership = cart.items.some(
    (item) => item.slug && findProduct(item.slug)?.category === "membership"
  );

  for (const item of cart.items) {
    const product = (item.slug && findProduct(item.slug)) || {
      id: item.slug || String(item.id),
      name: item.name,
      url: item.slug ? `/product/${item.slug}` : "/shop",
      image: item.image,
      sizes: [],
    };
    const size =
      product.sizes.find((s) => s.variationId === item.id) ||
      (product.sizes.length === 1 ? product.sizes[0] : null);
    const volume = product.sizes.length > 0 && hasVolume(product);
    // Before coupons: the order summary lists those on their own rows.
    const line = priceLine({
      product,
      quantity: item.quantity,
      charged: { unit: item.unitPrice ?? size?.price ?? 0, subtotal: item.lineSubtotal ?? item.lineTotal },
      listPrice: size?.price ?? null,
      withMembership,
    });
    const variant = {
      ...size,
      size: item.variantLabel || size?.size || "",
      price: line.unit,
      image: item.image || size?.image || product.image,
    };

    if (item.free) {
      gift = {
        key: item.key,
        name: `${item.name}, free gift`,
        size: variant.size,
        image: variant.image,
        quantity: item.quantity,
        total: 0,
        gift: true,
      };
      continue;
    }

    const full = Math.round(variant.price * item.quantity * 100) / 100;
    const total = line.total;
    memberTotal += line.memberSaved;
    // A change WooCommerce has not answered yet: the new quantity shows at once, the price waits.
    const wanted = edits[item.key];
    const coming = comingFor(incoming, item);
    lines.push({
      key: item.key,
      shown: wanted && wanted > 0 ? wanted : item.quantity + coming,
      pending: coming > 0 || (wanted !== undefined && wanted !== item.quantity),
      removing: wanted === 0,
      product,
      variant,
      quantity: item.quantity,
      total,
      full,
      memberBulk: line.memberBulk === true,
      backorder: item.backorder === true,
      tier: volume ? tierFor(item.quantity) : null,
      next: volume ? nextTier(product, item.quantity) : null,
      // What WooCommerce's codes took off this line (see src/data/codes.js).
      code: Math.max(0, (item.lineSubtotal ?? item.lineTotal) - item.lineTotal),
      // Used by the order summary's item list.
      name: product.name,
      size: variant.size,
      image: variant.image,
    });
  }

  const membership = lines.find((line) => line.product.category === "membership") || null;
  const goods = lines
    .filter((line) => line !== membership)
    .reduce((sum, line) => sum + line.total, 0);
  const memberSaved = Math.round(memberTotal * 100) / 100;
  const subtotal =
    Math.round((lines.reduce((sum, line) => sum + line.total, 0) - memberSaved) * 100) / 100;
  const saved = lines.reduce((sum, line) => sum + Math.max(0, line.full - line.total), 0);

  const codes = codesOnCart(lines, cart.coupons);
  // WooCommerce priced the cart as a member's without a membership in it: a signed-in member.
  const isMember = !membership && memberTotal > 0;

  return { lines, goods, membership, memberSaved, subtotal, saved, gift, codes, isMember, arriving: newArrivals(incoming, cart.items) };
}
