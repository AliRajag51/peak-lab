import React from "react";
import { Check } from "lucide-react";
import { findOrder } from "../orders";
import OrderSummary from "../components/OrderSummary";
import NotFound from "./NotFound";

export default function ConfirmationPage({ id }) {
  const order = findOrder(id);
  if (!order) return <NotFound />;

  return (
    <div className="wrap grid items-start gap-8 pb-16 pt-10 md:pb-24 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
      <div>
        <span className="grid size-14 place-items-center rounded-full bg-blue-deep text-white">
          <Check size={28} strokeWidth={2.6} aria-hidden="true" />
        </span>
        <h1 className="h-section mt-5">Thank you, {order.name}.</h1>
        <p className="mt-3 text-[17px] text-muted">
          Order <strong className="tnum text-ink">{order.id}</strong> is confirmed.
        </p>
        <p className="preview-note mt-5">
          Preview order. Nothing was charged, no email was sent and nothing will ship.
        </p>
        <dl className="mt-7 divide-y divide-ink/10 border-y border-ink/10 text-[15px]">
          {[
            ["Email", order.email],
            ["Shipping to", order.place],
            ["Payment", order.payment],
          ].map(([key, value]) => (
            <div key={key} className="flex justify-between gap-4 py-3.5">
              <dt className="text-muted">{key}</dt>
              <dd className="min-w-0 break-words text-right font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <h2 className="font-display mt-8 text-xl font-bold tracking-[-0.03em]">What happens next</h2>
        <p className="mt-2 max-w-[58ch] leading-relaxed text-muted">
          Orders placed before 6pm ET, Monday to Friday, ship the same day. You'll
          get a tracking email when yours is on its way.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`/track-order?order=${order.id}`} className="btn btn-ink">Track this order</a>
          <a href="/shop" className="btn btn-line">Keep shopping</a>
        </div>
      </div>
      <OrderSummary lines={order.lines} subtotal={order.subtotal} saved={order.saved} goods={order.goods ?? order.subtotal} memberSaved={order.memberSaved || 0} showItems />
    </div>
  );
}
