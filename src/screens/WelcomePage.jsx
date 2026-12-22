import React from "react";
import { BadgeCheck, Check, FlaskConical, Gift, ShoppingBag, Star, Truck } from "lucide-react";
import { useSite } from "../SiteContext";
import { bestsellers, money } from "../data/products";
import { COUNT, RATING } from "../components/ReviewBadge";
import { Ridges } from "../components/PageKit";
import ProductCard from "../components/ProductCard";

/*
 * The page a friend's link lands on (/r/<code> -> /welcome, src/app/r/[code]/route.js).
 * The offer's wording is the client's own, from the WordPress Welcome page; the
 * lines that follow the visitor's own cart are the storefront's.
 * The $25 itself is WooCommerce's: the friend's code, taken off once the cart
 * reaches $125 (api/cart, src/lib/referral.js).
 */

const STEPS = [
  "Browse the catalogue and add what you need.",
  <>
    Your <strong>$25</strong> comes off automatically once your cart reaches <strong>$125</strong>.
  </>,
  "Checkout — that’s it.",
];

function ShopNow({ className = "btn btn-ink" }) {
  return (
    <a href="/shop" className={className}>
      Shop now
    </a>
  );
}

/* Where the visitor's own $25 stands, from their cart. */
function YourOffer() {
  const { cart, ready, setDrawerOpen } = useSite();
  const friend = cart.friend;
  if (!ready || !friend) return null;

  const left = Math.max(0, friend.minimum - cart.subtotal);
  const progress = Math.min(100, (cart.subtotal / friend.minimum) * 100);
  const otherCode = !friend.applied && cart.coupons.length > 0;

  let title;
  let text;
  if (friend.applied) {
    title = "Your $25 is on your cart.";
    text = "It stays there through checkout.";
  } else if (friend.message) {
    title = "Your $25 could not be added.";
    text = friend.message;
  } else if (otherCode) {
    title = "Your $25 is saved.";
    text = "You chose another code for this order.";
  } else if (friend.off) {
    title = "Your $25 is saved.";
    text = "You took it off this cart. It is still yours on your next visit.";
  } else if (cart.subtotal > 0) {
    title = `Add ${money(left)} more and your $25 comes off.`;
    text = "It goes on by itself once your cart reaches $125.";
  } else {
    title = "Your $25 is saved on this device.";
    text = "It comes off by itself once your cart reaches $125. The link is good for 30 days.";
  }

  return (
    <div className="welcome-status page-card" role="status" aria-live="polite">
      <span className={`welcome-status-icon${friend.applied ? " is-done" : ""}`} aria-hidden="true">
        {friend.applied ? <Check size={22} strokeWidth={2.8} /> : <Gift size={22} strokeWidth={2} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-[19px] font-bold tracking-[-0.02em]">{title}</p>
        <p className="mt-1 text-[14.5px] leading-snug text-muted">{text}</p>
        {!friend.applied && !friend.off && !friend.message && !otherCode && cart.subtotal > 0 && (
          <div
            role="progressbar"
            aria-label="Cart toward your $25"
            aria-valuemin={0}
            aria-valuemax={friend.minimum}
            aria-valuenow={Math.round(Math.min(cart.subtotal, friend.minimum))}
            aria-valuetext={`${money(cart.subtotal)} of ${money(friend.minimum)}`}
            className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10"
          >
            <span className="block h-full rounded-full bg-blue transition-[width] duration-500" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>
      {cart.itemCount > 0 && (
        <button type="button" className="btn btn-line shrink-0" onClick={() => setDrawerOpen(true)}>
          <ShoppingBag size={16} aria-hidden="true" />
          View cart
        </button>
      )}
    </div>
  );
}

export default function WelcomePage() {
  const numbers = [
    [ShoppingBag, "45,000+", "Orders shipped"],
    [Star, RATING, `From ${COUNT} reviews`],
    [FlaskConical, "99%", "Third-party tested purity"],
    [Truck, "Same day", "Ships before 6PM EST"],
  ];
  const picks = bestsellers.slice(0, 4);

  return (
    <>
      <header className="page-head welcome-head">
        <Ridges />
        <div className="wrap welcome-hero">
          <div>
            <p className="eyebrow welcome-eyebrow">A friend sent you</p>
            <h1>$25 off your first order</h1>
            <p className="page-head-text">on any purchase over $125.</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <ShopNow className="btn btn-white" />
            </div>
            <p className="mt-4 text-[14px] text-white/70">Applied automatically at checkout — no code to enter.</p>
          </div>
          <div className="welcome-vials" aria-hidden="true">
            <img src="/assets/vials/bpc-157-5mg.webp" alt="" className="welcome-vial welcome-vial-back" />
            <img src="/assets/vials/ghk-cu-50mg.webp" alt="" className="welcome-vial welcome-vial-front" />
            <span className="welcome-ticket">
              <span className="welcome-ticket-amount">$25</span>
              <span className="welcome-ticket-label">off your first order</span>
            </span>
          </div>
        </div>
      </header>

      <div className="wrap relative z-[1] -mt-10">
        <YourOffer />
      </div>

      <section className="wrap py-12 md:py-14" aria-label="Peak Lab in numbers">
        <dl className="grid grid-cols-2 gap-6 border-y border-ink/10 py-8 lg:grid-cols-4">
          {numbers.map(([Icon, figure, name]) => (
            <div key={name} className="flex items-start gap-3">
              <Icon size={22} strokeWidth={1.9} className="mt-1.5 shrink-0 text-blue-deep" aria-hidden="true" />
              <div className="flex flex-col-reverse">
                <dt className="text-[14px] text-muted">{name}</dt>
                <dd className="font-display text-[24px] font-bold leading-tight tracking-[-0.04em] sm:text-[30px]">{figure}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-ground" aria-labelledby="welcome-steps">
        <div className="wrap py-14 md:py-20">
          <p className="eyebrow text-center text-blue-deep">How it works</p>
          <h2 id="welcome-steps" className="h-section mt-3 text-center">
            Three steps. That’s it.
          </h2>
          <ol className="welcome-steps mt-10">
            {STEPS.map((step, index) => (
              <li key={index}>
                <span className="welcome-step-number">{index + 1}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {picks.length > 0 && (
        <section className="wrap py-14 md:py-20" aria-labelledby="welcome-picks">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-blue-deep">Where most first orders start</p>
              <h2 id="welcome-picks" className="h-section mt-3">
                Our bestsellers
              </h2>
            </div>
            <a href="/shop" className="font-semibold text-blue-deep underline underline-offset-4 hover:text-ink">
              See every product
            </a>
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-2.5 sm:gap-[15px] lg:grid-cols-4">
            {picks.map((product) => (
              <ProductCard key={product.id} product={product} still />
            ))}
          </ul>
        </section>
      )}

      <section className="px-3 pb-14 sm:px-5 md:pb-20" aria-labelledby="welcome-waiting">
        <div className="cta-band relative isolate mx-auto max-w-7xl overflow-hidden">
          <div className="cta-inner">
            <BadgeCheck size={34} strokeWidth={1.8} className="mx-auto text-blue-deep" aria-hidden="true" />
            <h2 id="welcome-waiting" className="cta-title mt-3">
              Your $25 is waiting.
            </h2>
            <p className="mt-2 text-ink/70">Applied automatically at checkout.</p>
            <div className="mt-6 flex justify-center">
              <ShopNow />
            </div>
            <p className="mx-auto mt-6 max-w-xl text-[13px] leading-relaxed text-ink/55">
              For a first order only, one per customer. It can’t be combined with other codes. Your friend earns
              $25 in Peak Lab Rewards too.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
