import React, { useState } from "react";
import { Check, ArrowUpRight, Sparkles, ShoppingBag } from "lucide-react";
import { money, findProduct, memberPrice } from "../data/products";
import { useSite } from "../SiteContext";
import { BusyLabel } from "./Busy";

const MEMBERS_URL = "/membership";
const CONTACT_URL = "/contact";

const TIERS = [
  {
    key: "quarter",
    name: "3-Month",
    title: "3-Month Membership",
    card: "silver",
    price: "—",
    note: "Cancel anytime.",
    perks: [
      "The lowest prices on peptides",
      "20% off every order site-wide",
      "Priority restocks & member support",
      "Typically pays for itself in 1 order",
    ],
    cta: { label: "Learn more", href: MEMBERS_URL, style: "btn-line-light" },
    product: "membership-3-month",
  },
  {
    key: "yearly",
    name: "Yearly",
    title: "Yearly Membership",
    card: "blue",
    price: "—",
    period: "/year",
    note: "Cancel anytime.",
    perks: [
      "Same as 3-Month Membership",
      "Best value. Get 2 free months + 20% on every order",
      "Typically pays for itself in 3-4 orders",
    ],
    cta: { label: "Learn more", href: MEMBERS_URL, style: "btn-white" },
    product: "membership-yearly",
    featured: true,
  },
  {
    key: "lifetime",
    name: "Lifetime",
    title: "Lifetime Membership",
    card: "onyx",
    price: "—",
    note: "One membership, for good.",
    perks: ["Same as Yearly Membership", "Price-matching any online price"],
    cta: { label: "Contact us", href: CONTACT_URL, style: "btn-line-light" },
    product: "lifetime-membership",
  },
];

// The plan's price as WooCommerce sells it ("—" if the product is missing).
const amountOf = (tier) => (tier.product ? findProduct(tier.product)?.sizes?.[0]?.price ?? null : null);
function priceOf(tier) {
  const amount = amountOf(tier);
  return amount != null ? money(amount).replace(/\.00$/, "") : tier.price;
}

/* A real product at its store price and at the member price. */
function PriceExample() {
  const size = findProduct("wolverine-stack-bpc-157-tb-500")?.sizes?.find((s) => /^20\s*mg$/i.test(s.size));
  if (!size?.price) return null;
  return (
    <div className="mt-7 inline-flex flex-col items-center gap-3 rounded-[22px] border border-white/12 bg-white/[0.05] px-5 py-4 sm:flex-row sm:gap-5 sm:rounded-full sm:py-3 sm:pl-6 sm:pr-3">
      <span className="text-[14px] font-semibold text-white/80">BPC-157, TB-500 20mg Blend</span>
      <span className="flex items-center gap-3 sm:pr-2">
        <span className="rounded-full bg-blue px-3.5 py-1.5 text-[14px] font-bold text-white tnum">
          {money(memberPrice(size.price))} <span className="font-semibold text-white/80">member</span>
        </span>
        <span className="text-[13px] text-white/45">vs.</span>
        <span className="text-[14px] font-semibold text-white/55 tnum">
          <s className="decoration-white/40">{money(size.price)}</s> regular
        </span>
      </span>
    </div>
  );
}

/* The physical-looking membership card at the top of each tier. */
function MemberCard({ tier }) {
  return (
    <div className={`mcard mcard-${tier.card} tilt`} aria-hidden="true">
      <svg className="mcard-peak" viewBox="0 0 36 24">
        <path d="M1 23 L13 7 L17 12 L23 3 L35 23 Z" fill="currentColor" />
      </svg>
      <div className="flex items-start justify-between">
        <img src="/assets/logo.png" alt="" className="mcard-logo" />
        <span className="mcard-tag">Member</span>
      </div>
      <div className="mcard-foot mt-auto flex items-end justify-between">
        <div>
          <p className="mcard-label">Membership</p>
          <p className="mcard-name">{tier.name}</p>
        </div>
        <p className="mcard-off">
          20<span>%</span>
          <small>off</small>
        </p>
      </div>
    </div>
  );
}

// `page` is the full membership page, where the plans lead to sign-up.
export default function Membership({ page = false }) {
  const { add, adding } = useSite();
  const Heading = page ? "h1" : "h2";
  const [order, setOrder] = useState(250);
  // A what-if calculator on the advertised 20% member saving; the plan price is
  // WooCommerce's. The real saving is applied by WooCommerce Memberships.
  const plan = amountOf(TIERS[0]);
  const savings = order * 0.2;
  const payback = plan ? Math.ceil(plan / savings) : null;
  const yearly = savings * 12;

  return (
    <section
      id="membership"
      aria-labelledby="membership-heading"
      className="membership relative isolate overflow-hidden scroll-mt-24 px-4 py-16 text-white sm:px-6 md:py-24"
    >
      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <header className="reveal mx-auto flex max-w-3xl flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[12px] font-semibold tracking-[0.14em] text-[#8fd0ff] uppercase">
            <Sparkles size={14} strokeWidth={2} aria-hidden="true" />
            Peak Lab Membership
          </span>
          <Heading
            id="membership-heading"
            className="font-display mt-5 text-[clamp(2.4rem,6vw,4.6rem)] font-bold leading-[1.02] tracking-[-0.045em]"
          >
            Research members
            <br className="hidden sm:block" />{" "}
            <span className="membership-20">save more.</span>
          </Heading>
          <p className="mt-5 max-w-[52ch] text-[16px] leading-relaxed text-white/65 sm:text-[18px]">
            Get access to the lowest prices on all peptides.
          </p>
          <PriceExample />
        </header>

        {/* Tiers */}
        <div className="mt-12 grid items-stretch gap-5 md:mt-16 lg:grid-cols-3 lg:gap-6">
          {TIERS.map((tier, index) => (
            <article
              key={tier.key}
              className={`mtier reveal${tier.featured ? " mtier-featured max-lg:order-first max-lg:mt-3" : ""}`}
              style={{ "--rd": `${index * 90}ms` }}
            >
              {tier.featured && (
                <span className="mtier-ribbon">Best value</span>
              )}

              <MemberCard tier={tier} />

              <div className="mtier-body mt-7 flex flex-1 flex-col">
                <h3 className="font-display text-[20px] font-bold tracking-[-0.02em] text-white">
                  {tier.title}
                </h3>
                <p className="font-display mt-3 flex items-baseline gap-1.5 text-[clamp(2.6rem,4vw,3.4rem)] font-bold leading-none tracking-[-0.045em] tnum">
                  {priceOf(tier)}
                  {tier.period && (
                    <span className="text-[16px] font-semibold tracking-normal text-white/50">
                      {tier.period}
                    </span>
                  )}
                </p>
                <p className="mt-2 text-[14px] text-white/55">{tier.note}</p>

                <ul className="mt-6 flex-1 space-y-3 border-t border-white/10 pt-6 text-[15px] text-white/85">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-3">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-blue text-white">
                        <Check size={12} strokeWidth={3} aria-hidden="true" />
                      </span>
                      {perk}
                    </li>
                  ))}
                </ul>

                {tier.product ? (
                  <>
                    <button
                      type="button"
                      onClick={() => add(tier.product)}
                      disabled={adding.includes(tier.product)}
                      aria-busy={adding.includes(tier.product) || undefined}
                      className={`btn ${tier.cta.style} mt-8 !h-14 w-full text-[15px]`}
                    >
                      <BusyLabel busy={adding.includes(tier.product)} text="Adding">
                        <ShoppingBag size={17} strokeWidth={2.2} aria-hidden="true" />
                        Add to cart
                      </BusyLabel>
                    </button>
                    {!page && (
                      <a
                        href={MEMBERS_URL}
                        className="mt-3 inline-flex items-center justify-center gap-1 text-[13.5px] font-semibold text-white/70 underline underline-offset-4 hover:text-white"
                      >
                        Learn more
                        <ArrowUpRight size={14} strokeWidth={2.2} aria-hidden="true" />
                      </a>
                    )}
                  </>
                ) : (
                  <a
                    href={tier.cta.href}
                    className={`btn ${tier.cta.style} mt-8 !h-14 w-full text-[15px]`}
                  >
                    {tier.cta.label}
                    <ArrowUpRight size={17} strokeWidth={2.2} aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>

        {/* Savings calculator */}
        <div
          className="mcalc reveal mt-6 grid gap-6 rounded-[28px] p-6 sm:p-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-10"
          style={{ "--rd": "240ms" }}
        >
          <div>
            <p className="font-display text-[22px] font-bold tracking-[-0.02em]">
              What would you save?
            </p>
            <p className="mt-1 text-[14px] text-white/55">
              Drag to your typical order size.
            </p>
            <div className="mt-6 flex items-baseline justify-between">
              <label htmlFor="calc" className="text-[13px] font-semibold text-white/60">
                Order size
              </label>
              <span className="font-display text-[30px] font-bold tracking-[-0.03em] tnum">
                ${order}
              </span>
            </div>
            <input
              id="calc"
              type="range"
              min="50"
              max="1000"
              step="10"
              value={order}
              onChange={(event) => setOrder(Number(event.target.value))}
              style={{ "--fill": `${((order - 50) / 950) * 100}%` }}
              className="calc calc-dark mt-3"
              aria-describedby="calcOut"
            />
          </div>

          <div id="calcOut" aria-live="polite" className="grid grid-cols-3 gap-3">
            {[
              { label: "You save", value: money(savings), sub: "per order", accent: true },
              { label: "Per year", value: money(yearly), sub: "at 1 order a month" },
              {
                label: "3-Month pays off",
                value: payback ?? "—",
                sub: payback === 1 ? "order" : "orders",
              },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/[0.05] p-4">
                <p className="text-[10.5px] font-bold tracking-[0.12em] text-white/50 uppercase">
                  {stat.label}
                </p>
                <p
                  className={`font-display mt-1.5 text-[clamp(1.3rem,2.2vw,1.9rem)] font-bold tracking-[-0.03em] tnum ${
                    stat.accent ? "text-[#4fb4ff]" : "text-white"
                  }`}
                >
                  {stat.value}
                </p>
                <p className="text-[12px] text-white/50">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-4 text-center text-[12px] text-white/40">
          Based on 20% member savings{plan ? ` against a ${money(plan).replace(/\.00$/, "")} 3-Month membership` : ""}.
          Yearly figure assumes one order a month.
        </p>
      </div>
    </section>
  );
}
