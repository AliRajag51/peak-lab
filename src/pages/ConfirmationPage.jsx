import React from "react";
import { Check, Mail } from "lucide-react";
import { findOrder } from "../orders";
import OrderSummary from "../components/OrderSummary";
import NotFound from "./NotFound";

const STEPS = [
  ["Check your email", "Open the secure payment link we sent to the email on your order."],
  ["Complete payment", "Your order moves to processing as soon as payment is made."],
  ["We ship it", "Paid orders ship the same day before 6pm ET, Monday to Friday, with a tracking email."],
];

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
          Order <strong className="tnum text-ink">{order.id}</strong> is awaiting payment.
        </p>
        <div className="pay-link-note mt-5">
          <Mail size={18} aria-hidden="true" />
          <p>
            Thank you for your order. A secure payment link was sent to the email you
            have on file. Payment must be made to move the order to processing.
          </p>
        </div>
        <dl className="mt-7 divide-y divide-ink/10 border-y border-ink/10 text-[15px]">
          {[
            ["Email", order.email],
            ["Shipping to", order.place],
            ["Payment", `${order.payment} · awaiting payment`],
          ].map(([key, value]) => (
            <div key={key} className="flex justify-between gap-4 py-3.5">
              <dt className="text-muted">{key}</dt>
              <dd className="min-w-0 break-words text-right font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <h2 className="font-display mt-8 text-xl font-bold tracking-[-0.03em]">What happens next</h2>
        <ol className="pay-steps mt-4">
          {STEPS.map(([title, text], index) => (
            <li key={title}>
              <span className="tnum">{index + 1}</span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`/track-order?order=${order.id}`} className="btn btn-ink">Track this order</a>
          <a href="/shop" className="btn btn-line">Keep shopping</a>
        </div>
      </div>
      <OrderSummary
        lines={order.lines}
        subtotal={order.subtotal}
        saved={order.saved}
        goods={order.goods ?? order.subtotal}
        memberSaved={order.memberSaved || 0}
        promo={order.promo || null}
        showItems
      />
    </div>
  );
}
