import React, { useState } from "react";
import { ClipboardCheck, House, Package, ShieldCheck, Truck } from "lucide-react";
import { Questions } from "../components/PageKit";
import { TRACKING_FAQS } from "./CompanyPages";
import { BusyLabel } from "../components/Busy";
import { useSearch } from "../router";

const STEPS = [
  [ClipboardCheck, "Order placed", "We have your order."],
  [ShieldCheck, "Order checked", "Items and address verified."],
  [Package, "Packed", "Sealed vials packed with care."],
  [Truck, "Shipped", "Tracking link sent by email."],
  [House, "Delivered", "At your door."],
];

// WooCommerce status (via NVM Headless Core /track-order) -> how far along the steps.
const STEP_INDEX = { placed: 0, packed: 2, shipped: 3 };

export default function TrackPage() {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const startId = useSearch().get("order") || "";

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const res = await fetch("/api/track-order", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_number: form.get("order"), email: form.get("email") }),
      });
      const data = await res.json().catch(() => ({}));
      setResult(data.order || (res.status === 404 ? "missing" : { error: data.error }));
    } catch {
      setResult({ error: null });
    } finally {
      setBusy(false);
    }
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
            <input name="order" required defaultValue={startId} placeholder="12345" autoComplete="off" />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <button type="submit" disabled={busy} aria-busy={busy || undefined} className="btn btn-ink min-h-[48px]">
            <BusyLabel busy={busy} text="Checking">Track order</BusyLabel>
          </button>
        </form>

        <div aria-live="polite">
          {result === "missing" && (
            <p className="preview-note mt-7">
              We couldn't find that order with that email. Check both and try again,
              or email{" "}
              <a className="font-semibold underline" href="mailto:support@peaklabpeptides.com">
                support@peaklabpeptides.com
              </a>
              .
            </p>
          )}
          {result?.error !== undefined && (
            <p className="preview-note mt-7">
              {result.error || "Order lookup is temporarily unavailable."} Please try again shortly.
            </p>
          )}
          {result && result !== "missing" && result.error === undefined && (
            <section className="page-card mt-8" aria-labelledby="track-heading">
              <h2 id="track-heading" className="font-display text-xl font-bold tracking-[-0.03em]">
                Order <span className="tnum">#{result.number}</span>
              </h2>
              <p className="mt-1 text-[14px] text-muted">
                Placed{" "}
                {new Date(result.date).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
              <ol className="track mt-6">
                {STEPS.map(([Icon, title, text], index) => (
                  <li
                    key={title}
                    data-done={(result.step && index <= STEP_INDEX[result.step]) || undefined}
                    aria-current={result.step && index === STEP_INDEX[result.step] ? "step" : undefined}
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
                Order status: {result.statusLabel}.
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
