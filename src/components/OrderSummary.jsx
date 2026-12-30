import React from "react";
import { money } from "../data/products";
import { shippingFor } from "../data/rewards";
import { useSite } from "../SiteContext";

export { FREE_SHIPPING } from "../data/rewards";

export default function OrderSummary({
  lines,
  subtotal,
  saved,
  memberSaved = 0,
  goods = subtotal,
  codes = null,
  showItems = false,
  children,
}) {
  // Coupons, fees (e.g. Route shipping protection), shipping and the base total
  // are WooCommerce's. The client's storefront-only offers (volume pricing and
  // the member discount, see useCartLines) are then taken off that total.
  const { cart } = useSite();
  const shippingRule = shippingFor(goods);
  const wcShipping = cart.needsShipping && cart.shipping > 0 ? money(cart.shipping) : null;
  const shipping = wcShipping || shippingRule;
  const items = subtotal + saved + memberSaved;
  // Codes do not stack with bulk pricing: what WooCommerce still takes off there is put back (src/data/codes.js).
  const coupons = codes?.coupons || cart.coupons || [];
  const held = codes?.held || 0;
  const fees = cart.fees || [];
  const offers = cart.items.reduce((sum, item) => sum + (item.lineSubtotal ?? item.lineTotal), 0) - subtotal;
  const total = Math.max(0, Math.round((cart.total - offers + held) * 100) / 100);
  return (
    <section aria-labelledby="summary-heading" className="page-card lg:sticky lg:top-24">
      <h2 id="summary-heading" className="font-display text-xl font-bold tracking-[-0.03em]">
        Order summary
      </h2>
      {showItems && (
        <ul className="mt-4 space-y-3">
          {lines.map((line) => (
            <li key={line.key} className="flex items-center gap-3">
              <img src={line.image} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1 text-[14px]">
                <p className="font-semibold leading-snug">{line.name}</p>
                <p className="text-[13px] text-muted">
                  {line.size} × {line.quantity}
                </p>
              </div>
              <span className={`tnum text-[14px] font-semibold${line.gift ? " text-blue-deep" : ""}`}>
                {line.gift ? "Free" : money(line.total)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-5 space-y-2.5 border-t border-ink/10 pt-4 text-[14.5px]">
        {(saved > 0.004 || memberSaved > 0 || coupons.length > 0 || fees.length > 0) && (
          <div className="flex justify-between gap-4 text-muted">
            <dt>Items</dt>
            <dd className="tnum">{money(items)}</dd>
          </div>
        )}
        {saved > 0.004 && (
          <div className="flex justify-between gap-4 font-semibold text-blue-deep">
            <dt>Volume savings</dt>
            <dd className="tnum">−{money(saved)}</dd>
          </div>
        )}
        {memberSaved > 0 && (
          <div className="flex justify-between gap-4 font-semibold text-blue-deep">
            <dt>Member discount{lines.some((line) => line.memberBulk) ? "" : " (20%)"}</dt>
            <dd className="tnum">−{money(memberSaved)}</dd>
          </div>
        )}
        {coupons.map((coupon) => (
          <div key={coupon.code} className="flex justify-between gap-4 font-semibold text-blue-deep">
            <dt>{coupon.friend ? "Your friend's $25 off" : `Promo code ${coupon.code.toUpperCase()}`}</dt>
            <dd className="tnum">−{money(coupon.discount)}</dd>
          </div>
        ))}
        {/* A friend's $25 (src/lib/referral.js): WooCommerce takes it off once the cart reaches $125. */}
        {cart.friend && !cart.friend.applied && !cart.friend.off && !coupons.length && cart.subtotal < cart.friend.minimum && (
          <p className="text-[13px] font-semibold leading-snug text-blue-deep">
            Add {money(cart.friend.minimum - cart.subtotal)} more and your friend's $25 comes off.
          </p>
        )}
        {cart.friend?.message && <p className="text-[13px] leading-snug text-muted">{cart.friend.message}</p>}
        {held > 0 && (
          <p className="text-[13px] leading-snug text-muted">
            Codes cannot be combined with bulk pricing. They work on items without it.
          </p>
        )}
        {fees.map((fee) => (
          <div key={fee.key} className="flex justify-between gap-4 text-muted">
            <dt>{fee.name}</dt>
            <dd className="tnum">{money(fee.amount)}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 text-muted">
          <dt>Shipping</dt>
          <dd className={shipping ? "font-semibold text-blue-deep" : undefined}>
            {shipping || "Calculated at checkout"}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-ink/10 pt-3">
          <dt className="font-semibold">{wcShipping || shippingRule ? "Total" : "Total before shipping"}</dt>
          <dd className="font-display tnum text-2xl font-bold tracking-tight">{money(total)}</dd>
        </div>
      </dl>
      {children}
    </section>
  );
}
