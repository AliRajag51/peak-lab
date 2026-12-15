import React from "react";
import { money } from "../data/products";

export const FREE_SHIPPING = 200;

export default function OrderSummary({ lines, subtotal, saved, showItems = false, children }) {
  const freeShipping = subtotal >= FREE_SHIPPING;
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
              <span className="tnum text-[14px] font-semibold">{money(line.total)}</span>
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-5 space-y-2.5 border-t border-ink/10 pt-4 text-[14.5px]">
        {saved > 0.004 && (
          <>
            <div className="flex justify-between gap-4 text-muted">
              <dt>Items</dt>
              <dd className="tnum">{money(subtotal + saved)}</dd>
            </div>
            <div className="flex justify-between gap-4 font-semibold text-blue-deep">
              <dt>Volume savings</dt>
              <dd className="tnum">−{money(saved)}</dd>
            </div>
          </>
        )}
        <div className="flex justify-between gap-4 text-muted">
          <dt>Shipping</dt>
          <dd>{freeShipping ? "Free" : "Not included yet"}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-ink/10 pt-3">
          <dt className="font-semibold">{freeShipping ? "Total" : "Total before shipping"}</dt>
          <dd className="font-display tnum text-2xl font-bold tracking-tight">{money(subtotal)}</dd>
        </div>
      </dl>
      {children}
    </section>
  );
}
