import React, { useState } from "react";
import { CheckCircle2, Mail, Tag, X } from "lucide-react";
import { useSite } from "../SiteContext";
import useCartLines from "../useCartLines";
import OrderSummary from "../components/OrderSummary";
import { navigate } from "../router";
import { saveOrder } from "../orders";
import { EmptyCart } from "./CartPage";
import { money } from "../data/products";
import { checkPromo, copiedCode } from "../data/promos";

// Coupon box in the order summary. A code copied from the announcement bar
// is already filled in; the shopper still applies it.
function PromoField({ goods, promo, onApply }) {
  const [code, setCode] = useState(copiedCode);
  const [error, setError] = useState("");

  const apply = () => {
    const result = checkPromo(code, goods);
    setError(result.error || "");
    if (!result.error) onApply(result);
  };

  if (promo) {
    return (
      <div className="promo-applied" role="status">
        <CheckCircle2 size={18} aria-hidden="true" />
        <span>
          Promo code <strong>{promo.code}</strong> applied. You save {money(promo.amount)}.
        </span>
        <button type="button" aria-label={`Remove promo code ${promo.code}`} onClick={() => onApply(null)}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="promo-field">
      <label htmlFor="promo" className="promo-label">
        <Tag size={15} aria-hidden="true" /> Promo code
      </label>
      <div className="promo-row">
        <input
          id="promo"
          value={code}
          placeholder="Enter code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? "promo-error" : undefined}
          onChange={(event) => {
            setCode(event.target.value);
            setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              apply();
            }
          }}
        />
        <button type="button" className="btn btn-line" onClick={apply}>
          Apply
        </button>
      </div>
      {error && (
        <p id="promo-error" role="alert" className="promo-error">
          {error}
        </p>
      )}
    </div>
  );
}

function Field({ label, name, className = "", required = true, ...input }) {
  return (
    <label className={`field ${className}`}>
      <span>{label}</span>
      <input name={name} required={required} {...input} />
    </label>
  );
}

export default function CheckoutPage() {
  const { clearCart } = useSite();
  const { lines, subtotal, saved, goods, memberSaved, gift } = useCartLines();
  const [failed, setFailed] = useState(false);
  const [promo, setPromo] = useState(null);
  if (!lines.length) return <EmptyCart />;

  const items = lines.map(({ key, product, variant, quantity, total }) => ({
    key,
    name: product.name,
    size: variant.size,
    image: variant.image || product.image,
    quantity,
    total,
  }));
  if (gift) items.push(gift);

  const submit = (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    let id;
    try {
      // The street address, ZIP and phone are deliberately not kept.
      id = saveOrder({
        email: form.email,
        name: form.first,
        place: `${form.city}, ${form.state.toUpperCase()}`,
        payment: form.payment,
        lines: items,
        subtotal,
        saved,
        goods,
        memberSaved,
        promo,
        total: Math.round((subtotal - (promo?.amount || 0)) * 100) / 100,
      });
    } catch {
      setFailed(true);
      return;
    }
    navigate(`/order-confirmed/${id}`);
    clearCart();
  };

  return (
    <div className="wrap pb-16 pt-8 md:pb-24">
      <h1 className="h-section mb-7">Checkout</h1>
      <form onSubmit={submit} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
        <div className="space-y-9">
          <fieldset>
            <legend className="form-legend">Contact</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" name="email" type="email" autoComplete="email" />
              <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" required={false} />
            </div>
          </fieldset>
          <fieldset>
            <legend className="form-legend">Shipping address</legend>
            <div className="grid gap-4 sm:grid-cols-6">
              <Field label="First name" name="first" autoComplete="given-name" className="sm:col-span-3" />
              <Field label="Last name" name="last" autoComplete="family-name" className="sm:col-span-3" />
              <Field label="Address" name="address" autoComplete="street-address" className="sm:col-span-6" />
              <Field label="City" name="city" autoComplete="address-level2" className="sm:col-span-3" />
              <Field
                label="State"
                name="state"
                autoComplete="address-level1"
                pattern="[A-Za-z]{2}"
                title="Two letters, like SD"
                maxLength={2}
                className="sm:col-span-1"
              />
              <Field
                label="ZIP code"
                name="zip"
                autoComplete="postal-code"
                inputMode="numeric"
                pattern="[0-9]{5}(-[0-9]{4})?"
                title="Five digits, like 57105"
                className="sm:col-span-2"
              />
            </div>
            <p className="mt-3 text-[13.5px] text-muted">We ship within the United States only.</p>
          </fieldset>
          <fieldset>
            <legend className="form-legend">Payment</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {["Credit card", "Zelle"].map((method, index) => (
                <label key={method} className="pay-option">
                  <input type="radio" name="payment" value={method} defaultChecked={index === 0} />
                  {method}
                </label>
              ))}
            </div>
            <div className="pay-link-note mt-4">
              <Mail size={18} aria-hidden="true" />
              <p>
                <strong>Secure payment link.</strong> After you place your order, we
                email a secure payment link to the address above. No card details are
                entered on this page. Your order moves to processing once payment is made.
              </p>
            </div>
          </fieldset>
        </div>
        <OrderSummary lines={items} subtotal={subtotal} saved={saved} goods={goods} memberSaved={memberSaved} promo={promo} showItems>
          <PromoField goods={goods} promo={promo} onApply={setPromo} />
          <button type="submit" className="btn btn-ink mt-5 min-h-[48px] w-full">
            Place order
          </button>
          {failed && (
            <p role="alert" className="mt-3 text-[13.5px] font-semibold text-red-700">
              Your browser blocked saving the order. Allow site storage and try again.
            </p>
          )}
          <a
            href="/cart"
            className="mt-4 block text-center text-[14px] font-semibold text-blue-deep underline underline-offset-4"
          >
            Edit cart
          </a>
        </OrderSummary>
      </form>
    </div>
  );
}
