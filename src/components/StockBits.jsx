import React, { useId, useState } from "react";
import { Bell, Check, FlaskConical, PackageOpen } from "lucide-react";
import { NOTIFY_ID, shipDay, stockState } from "../data/stock";
import { BusyLabel } from "./Busy";

/* On the picture of a sold out size: "Out of stock", and "Currently in testing" under it (short on a phone's small card). */
export function StockBadges({ size, short = false, className = "" }) {
  const state = stockState(size);
  if (!state) return null;
  return (
    <span className={`stock-badges ${className}`}>
      <span className={`stock-badge${state === "backorder" ? " is-backorder" : ""}`}>{state === "backorder" ? "Backorder" : "Out of stock"}</span>
      {state === "testing" && (
        <span className="stock-badge is-testing">
          {short && <span className="sm:hidden">In testing</span>}
          <span className={short ? "hidden sm:inline" : undefined}>Currently in testing</span>
        </span>
      )}
    </span>
  );
}

const NOTES = {
  testing: [FlaskConical, "Currently in testing", "The lab results for this batch are not back yet. We will add the certificate of analysis to this page as soon as we have it."],
  backorder: [PackageOpen, "Available on backorder", "This size is out of stock right now. You can still order it, and it ships as soon as new stock arrives."],
};

/* The product page's line about a size that is in testing or on backorder. */
export function StockNote({ size }) {
  const [Icon, title, text] = NOTES[stockState(size)] || [];
  if (!title) return null;
  const day = shipDay(size);
  return (
    <div className="stock-note">
      <Icon size={19} strokeWidth={2} aria-hidden="true" className="mt-0.5 shrink-0 text-blue-deep" />
      <p>
        <strong>{title}</strong>
        <span>
          {day ? <>This size is out of stock right now. You can still order it. We expect it to ship around <b className="font-semibold text-ink">{day}</b>.</> : text}
        </span>
      </p>
    </div>
  );
}

/* "Notify me when it is back": WordPress keeps the list and sends one email (plugin Peak Lab Stock Options). */
export function NotifyMe({ product, size }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const field = useId();
  if (!size.notify || !["out", "testing"].includes(stockState(size))) return null;

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const website = new FormData(event.currentTarget).get("website");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.wcId, variationId: size.variationId || 0, email: email.trim(), website }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) setDone(email.trim());
      else setError(data.error || "That did not work. Please try again in a minute.");
    } catch {
      setError("That did not work. Please check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <section id={NOTIFY_ID} className="notify-box" aria-labelledby={`${field}-title`}>
      <h2 id={`${field}-title`}>
        <Bell size={16} strokeWidth={2.2} aria-hidden="true" />
        Notify me when it is back in stock
      </h2>
      <div aria-live="polite">
        {done && (
          <p className="notify-done">
            <Check size={16} strokeWidth={2.6} aria-hidden="true" />
            <span>
              Done. We will email <strong>{done}</strong> when {product.name} {size.size} is back.
            </span>
          </p>
        )}
      </div>
      {!done && (
        <form onSubmit={submit}>
          <label htmlFor={field} className="sr-only">Email address</label>
          <input
            id={field}
            type="email"
            required
            maxLength={190}
            autoComplete="email"
            placeholder="Your email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${field}-help`}
          />
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="notify-trap" />
          <button type="submit" className="btn btn-ink" disabled={busy} aria-busy={busy || undefined}>
            <BusyLabel busy={busy} text="Saving">Notify me</BusyLabel>
          </button>
          <p id={`${field}-help`} role={error ? "alert" : undefined} className={error ? "notify-error" : "notify-help"}>
            {error || "One email when it is back. No newsletter."}
          </p>
        </form>
      )}
    </section>
  );
}
