import React from "react";
import { money } from "../data/products";
import { shippingFor } from "../data/rewards";

export { FREE_SHIPPING } from "../data/rewards";

export default function OrderSummary({
  lines,
  subtotal,
  saved,
  memberSaved = 0,
  goods = subtotal,
  promo = null,
  showItems = false,
  children,
}) {
  const shipping = shippingFor(goods);
  const items = subtotal + saved + memberSaved;
  const off = promo?.amount || 0;
  const total = Math.round((subtotal - off) * 100) / 100;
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
        {(saved > 0.004 || memberSaved > 0 || off > 0) && (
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
            <dt>Member discount (20%)</dt>
            <dd className="tnum">−{money(memberSaved)}</dd>
          </div>
        )}
        {off > 0 && (
          <div className="flex justify-between gap-4 font-semibold text-blue-deep">
            <dt>Promo code {promo.code}</dt>
            <dd className="tnum">−{money(off)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4 text-muted">
          <dt>Shipping</dt>
          <dd className={shipping ? "font-semibold text-blue-deep" : undefined}>
            {shipping || "Not included yet"}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-ink/10 pt-3">
          <dt className="font-semibold">{shipping ? "Total" : "Total before shipping"}</dt>
          <dd className="font-display tnum text-2xl font-bold tracking-tight">{money(total)}</dd>
        </div>
      </dl>
      {children}
    </section>
  );
}
