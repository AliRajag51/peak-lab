import React, { useEffect, useRef } from "react";
import { BadgeCheck, Minus, Plus, Tag } from "lucide-react";
import { money, checkoutAvailable } from "../data/products";
import { TIERS, VOLUME_TIERS, lineTotal, savePercent, tierFor } from "../data/pricing";
import { BusyLabel, useLeaving } from "./Busy";
import { useSite } from "../SiteContext";
import { giftState } from "../lib/gift-tiers";

export function SaleBadge({ variant, className = "" }) {
  const percent = savePercent(variant);
  if (!percent) return null;
  return (
    <span className={`sale-badge ${className}`}>
      <Tag size={11} strokeWidth={2.6} aria-hidden="true" />
      Save {percent}%
    </span>
  );
}

export function WasPrice({ variant, className = "" }) {
  if (!savePercent(variant)) return null;
  return (
    <s className={`tnum font-medium text-muted ${className}`}>
      <span className="sr-only">Regular price </span>
      {money(variant.was)}
    </s>
  );
}

export function CoaLink({ product, className = "" }) {
  if (!product.coa) return null;
  return (
    <a
      href={product.coa}
      className={`coa-link ${className}`}
      aria-label={`${product.purity} purity. View COA for ${product.name}`}
    >
      <BadgeCheck size={14} strokeWidth={2.3} aria-hidden="true" />
      <span>{product.purity}</span>
      <u>View COA</u>
    </a>
  );
}

export function Stepper({ label, quantity, onChange }) {
  const button =
    "grid size-9 place-items-center rounded-full text-ink transition-colors hover:bg-blue/10 hover:text-blue-deep disabled:opacity-30";
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex shrink-0 items-center rounded-full border border-ink/10 bg-white p-0.5"
    >
      <button
        type="button"
        className={button}
        aria-label="Decrease quantity"
        disabled={quantity <= 1}
        onClick={() => onChange(quantity - 1)}
      >
        <Minus size={14} />
      </button>
      <span className="tnum w-8 text-center text-sm font-semibold" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        className={button}
        aria-label="Increase quantity"
        onClick={() => onChange(quantity + 1)}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}

// The 1 / 3 / 5 / 10+ vial choice.
export function VolumePicker({ product, variant, quantity, onChange }) {
  if (!VOLUME_TIERS) return null;
  const active = tierFor(quantity).min;
  return (
    <div className="tiers" role="group" aria-label="Quantity pricing">
      {TIERS.map((tier) => (
        <button
          key={tier.min}
          type="button"
          className="tier"
          aria-pressed={tier.min === active}
          data-top={tier.min === 10 || undefined}
          onClick={() => onChange(tier.min)}
        >
          {tier.flag && <span className="tier-flag">{tier.flag}</span>}
          <strong>{tier.label}</strong>
          <span className="tier-saving">{tier.saving || "Sale price"}</span>
          <span className="tier-each tnum">
            <b>{money(lineTotal(product, variant.price, tier.min) / tier.min)}</b> each
          </span>
        </button>
      ))}
    </div>
  );
}

/*
 * The cart's checkout button. Checkout is WooCommerce's own page, reached
 * through the NVM handoff; against the live store that needs a WordPress
 * setting changed only at go-live, so until then the button says so.
 */
export function CheckoutButton({ className }) {
  const [leaving, setLeaving] = useLeaving();
  // Pressed while the cart is still being saved: checkout opens by itself once WooCommerce has everything. If
  // something was refused, the shopper stays and reads why.
  const { settling, failures, cart, setGiftsFor } = useSite();
  // Gifts the order has earned and nobody chose: ask first (GiftTiers.jsx goes on to checkout from there).
  const giftsOpen = (giftState(cart.giftTiers)?.open || 0) > 0;
  const waiting = useRef(null);
  useEffect(() => {
    if (waiting.current === null || settling) return;
    const refused = failures !== waiting.current;
    waiting.current = null;
    if (refused) setLeaving(false);
    else if (giftsOpen) {
      setLeaving(false);
      setGiftsFor("checkout");
    }
    else window.location.assign("/checkout");
  }, [settling, failures, setLeaving, giftsOpen, setGiftsFor]);
  const open = (event) => {
    // A new tab leaves this page where it is.
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (leaving) return event.preventDefault();
    if (settling) {
      event.preventDefault();
      waiting.current = failures;
    } else if (giftsOpen) {
      event.preventDefault();
      setGiftsFor("checkout");
      return;
    }
    setLeaving(true);
  };
  if (checkoutAvailable) {
    return (
      <a href="/checkout" className={className} onClick={open} aria-busy={leaving || undefined}>
        <BusyLabel busy={leaving} text="Opening checkout">Checkout</BusyLabel>
      </a>
    );
  }
  return (
    <button type="button" className={className} disabled aria-disabled="true" title="Checkout opens on WooCommerce at go-live">
      Checkout opens at go-live
    </button>
  );
}
