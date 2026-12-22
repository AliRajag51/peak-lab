import React, { useId, useState } from "react";
import { X } from "lucide-react";
import { useSite } from "../SiteContext";
import { money } from "../data/products";
import { BusyLabel } from "./Busy";

/*
 * Where the shopper types a discount code, as on WordPress's cart page. The
 * code goes to WooCommerce, which decides; the answer is shown under the box.
 * The checkout carries on with the same cart, so the code stays on it.
 *
 * showDiscount: also list what each code takes off (the drawer has no summary).
 */
export default function PromoCode({ className = "", showDiscount = false }) {
  const { cart, applyCoupon, removeCoupon } = useSite();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const id = useId();
  const coupons = cart.coupons || [];

  const apply = async (event) => {
    event.preventDefault();
    const value = code.trim();
    if (busy) return;
    if (!value) return setError("Enter a code.");
    setBusy("apply");
    setError("");
    const result = await applyCoupon(value);
    setBusy("");
    if (result.ok) setCode("");
    else setError(result.error || "That code could not be applied.");
  };

  const remove = async (value) => {
    if (busy) return;
    setBusy(value);
    setError("");
    const result = await removeCoupon(value);
    setBusy("");
    if (!result.ok) setError(result.error || "That code could not be removed.");
  };

  return (
    <div className={className}>
      {coupons.map((coupon) => (
        <div key={coupon.code} className="mb-2 flex items-center justify-between gap-3 text-[14px] font-semibold text-blue-deep">
          <span className="min-w-0 truncate">
            {coupon.friend ? "Your friend's $25" : coupon.code.toUpperCase()} applied
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {showDiscount && <span className="tnum">−{money(coupon.discount)}</span>}
            <button
              type="button"
              onClick={() => remove(coupon.code)}
              disabled={Boolean(busy)}
              aria-label={`Remove code ${coupon.code.toUpperCase()}`}
              className="grid size-8 place-items-center rounded-full text-muted hover:bg-soft hover:text-ink disabled:opacity-50"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </span>
        </div>
      ))}
      <form onSubmit={apply} className="flex gap-2" noValidate>
        <label htmlFor={id} className="sr-only">Discount code</label>
        <input
          id={id}
          name="code"
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            if (error) setError("");
          }}
          placeholder="Discount code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={60}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-11 min-w-0 flex-1 rounded-full border border-ink/15 bg-white px-4 text-[16px] uppercase text-ink placeholder:normal-case placeholder:text-muted focus:border-blue-deep focus:outline-none focus:ring-2 focus:ring-blue-deep/20"
        />
        <button type="submit" disabled={Boolean(busy)} aria-busy={busy === "apply" || undefined} className="btn btn-line min-h-[44px] shrink-0 !px-5 disabled:opacity-60">
          <BusyLabel busy={busy === "apply"} text="Applying">Apply</BusyLabel>
        </button>
      </form>
      <p id={`${id}-error`} role="alert" className={error ? "mt-2 text-[13px] leading-snug text-red-700" : "sr-only"}>
        {error}
      </p>
    </div>
  );
}
