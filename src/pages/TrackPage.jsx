import React, { useState } from "react";
import { ClipboardCheck, House, Package, ShieldCheck, Truck } from "lucide-react";
import { findOrder } from "../orders";
import { Questions } from "../components/PageKit";
import { TRACKING_FAQS } from "./CompanyPages";

const STEPS = [
  [ClipboardCheck, "Order placed", "We have your order."],
  [ShieldCheck, "Order checked", "Items and address verified."],
  [Package, "Packed", "Sealed vials packed with care."],
  [Truck, "Shipped", "Tracking link sent by email."],
  [House, "Delivered", "At your door."],
];

export default function TrackPage() {
  const [result, setResult] = useState(null);
  const startId = new URLSearchParams(location.search).get("order") || "";

  const submit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setResult(findOrder(form.get("order"), form.get("email")) || "missing");
  };

  return (
    <>
    <div className="wrap pb-10 pt-10">
      <div className="mx-auto max-w-[760px]">
        <h1 className="h-section">Track Your Peak Lab Order</h1>
        <p className="mt-3 text-muted">
          Real-time updates on every shipment. Enter the order number from your confirmation and the email you used.
        </p>
        <form onSubmit={submit} className="mt-7 grid items-end gap-4 sm:grid-cols-[1fr_1.4fr_auto]">
          <label className="field">
            <span>Order number</span>
            <input name="order" required defaultValue={startId} placeholder="PL-123456" autoComplete="off" />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <button type="submit" className="btn btn-ink min-h-[48px]">Track order</button>
        </form>

        <div aria-live="polite">
          {result === "missing" && (
            <p className="preview-note mt-7">
              We couldn't find that order with that email. Check both and try again,
              or email{" "}
              <a className="font-semibold underline" href="mailto:support@peaklabpeptides.com">
                support@peaklabpeptides.com
              </a>
              . Only preview orders placed in this browser can be tracked for now.
            </p>
          )}
          {result && result !== "missing" && (
            <section className="page-card mt-8" aria-labelledby="track-heading">
              <h2 id="track-heading" className="font-display text-xl font-bold tracking-[-0.03em]">
                Order <span className="tnum">{result.id}</span>
              </h2>
              <p className="mt-1 text-[14px] text-muted">
                Placed{" "}
                {new Date(result.placedAt).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
                , shipping to {result.place}
              </p>
              <ol className="track mt-6">
                {STEPS.map(([Icon, title, text], index) => (
                  <li
                    key={title}
                    data-done={index === 0 || undefined}
                    aria-current={index === 0 ? "step" : undefined}
                  >
                    <span className="track-icon">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <div>
                      <strong>{title}</strong>
                      <p>{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="preview-note mt-6">
                Preview order. Live status starts once the store is connected.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
    <Questions title="Frequently Asked Questions" items={TRACKING_FAQS} />
    <p className="wrap pb-14 text-muted">
      Still have questions? Our team replies within one business day.{" "}
      <a href="mailto:support@peaklabpeptides.com" className="text-link">Email Support</a>
    </p>
    </>
  );
}
