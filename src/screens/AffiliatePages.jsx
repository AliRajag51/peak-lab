import React, { useState } from "react";
import { ArrowRight, CircleCheck, Gift, Infinity as Lifetime, Plus, Wallet } from "lucide-react";
import { AFFILIATE, COMMISSION_TIERS, INSTANT_APPROVAL, commissionFor, commissionTier } from "../data/affiliate";

/*
 * The affiliate program page (client's clean-up, 29 Dec 2026): one main action, a calculator
 * and the three tiers it moves through. The rules live in the terms and the questions.
 */

const dollars = (value) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const MAX_SALES = 30000;
const LOWEST = COMMISSION_TIERS[0].percent;
const HIGHEST = COMMISSION_TIERS.at(-1).percent;
const RATES = `${LOWEST}\u2013${HIGHEST}%`;

const Join = () => (
  <a href={AFFILIATE.register} className="btn aff-cta">
    Become an affiliate <ArrowRight size={20} aria-hidden="true" />
  </a>
);

function Calculator({ sales, onChange }) {
  return (
    <aside className="aff-calc" aria-label="Commission calculator">
      <label htmlFor="aff-sales">Your referral sales per month</label>
      <strong className="aff-sales tnum" aria-hidden="true">{dollars(sales)}</strong>
      <input
        id="aff-sales"
        type="range"
        min="0"
        max={MAX_SALES}
        step="500"
        value={sales}
        aria-valuetext={dollars(sales)}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ "--fill": `${(sales / MAX_SALES) * 100}%` }}
        className="calc"
      />
      <div className="aff-marks tnum" aria-hidden="true">
        {COMMISSION_TIERS.map(({ from }) => (
          <span key={from} style={{ left: `${(from / MAX_SALES) * 100}%` }}>{from ? `$${from / 1000}k` : "$0"}</span>
        ))}
        <span style={{ left: "100%" }}>${MAX_SALES / 1000}k</span>
      </div>
      <dl aria-live="polite">
        <div>
          <dt>Your tier</dt>
          <dd className="tnum">{commissionTier(sales).percent}%</dd>
        </div>
        <div>
          <dt>You earn per month</dt>
          <dd className="tnum">{dollars(commissionFor(sales))}</dd>
        </div>
      </dl>
      <p className="aff-small mt-4">Estimate only. Each rate applies to the sales within its tier.</p>
    </aside>
  );
}

function Tiers({ sales }) {
  const current = commissionTier(sales);
  return (
    <section className="aff-tiers" aria-labelledby="tiers-heading">
      <div className="wrap py-16 md:py-24">
        <h2 id="tiers-heading" className="h-section text-center">Sell more. Earn a higher rate.</h2>
        <p className="mt-4 text-center text-[17px] text-white/85">Your tier follows your referral sales each month.</p>
        <ul className="aff-tier-cards">
          {COMMISSION_TIERS.map((tier) => (
            <li key={tier.from} data-on={tier === current || undefined}>
              <div>
                <strong className="tnum">{tier.percent}%</strong>
                <p className="tnum mt-3 font-semibold !text-white">{tier.label} a month</p>
                <p>{tier.from ? `Unlocks at ${dollars(tier.from)}` : "Everyone starts here"}</p>
              </div>
              <span className="aff-tier-bar" style={{ "--level": `${(tier.percent / HIGHEST) * 100}%` }} aria-hidden="true" />
            </li>
          ))}
        </ul>
        <ul className="aff-perks">
          <li><Lifetime size={22} aria-hidden="true" />Lifetime commission</li>
          <li><Gift size={22} aria-hidden="true" />10% off your referrals' first order</li>
          <li><Wallet size={22} aria-hidden="true" />Paid monthly</li>
        </ul>
      </div>
    </section>
  );
}

const STEPS = [
  ["Sign up", INSTANT_APPROVAL ? "Join free. You are approved instantly." : "Join free in a few minutes."],
  ["Share", "Send out your link or discount code."],
  ["Get paid", "Track your sales and get paid monthly."],
];

const QUESTIONS = [
  ["How much can I earn?", "Your rate depends on your referral sales each month: 15% on the first $5,000, 20% from $5,000 to $20,000, and 25% above $20,000. Tiers restart every month, and there is no cap. Memberships are excluded."],
  ["When do I get paid?", "Commissions are paid monthly. Payout details are in your affiliate dashboard."],
  ["Who can join?", `Researchers, educators, labs, and content creators whose audiences are interested in research-grade peptides.${INSTANT_APPROVAL ? " Approval is instant." : " Accounts are subject to approval."}`],
  ["How long does commission last?", "For life, on qualifying purchases from the customers you refer."],
  ["What can I share, and where?", "Share your link or discount code on your site, by email, or on social media. Keep it to research use only: no medical claims, and nothing that suggests human use."],
];

export function AffiliatesPage() {
  const [sales, setSales] = useState(10000);
  return (
    <>
      <header className="aff-hero">
        <div className="wrap">
          <div>
            <p className="eyebrow text-blue-deep">Peak Lab affiliate program</p>
            <h1>Partner with Peak{"\u00a0"}Lab. <span>Earn on every order you refer.</span></h1>
            <p className="aff-lead">Your own discount code, {RATES} commission, and monthly payouts.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Join />
              <p className="aff-instant">
                <CircleCheck size={20} aria-hidden="true" />
                {INSTANT_APPROVAL ? "Instant approval. Free to join." : "Free to join."}
              </p>
            </div>
            <p className="mt-6 text-[15px] text-muted">
              Already an affiliate? <a href={AFFILIATE.area} className="text-link">Open your dashboard</a>
            </p>
          </div>
          <Calculator sales={sales} onChange={setSales} />
        </div>
      </header>

      <Tiers sales={sales} />

      <section className="wrap py-16 text-center md:py-24" aria-labelledby="join-heading">
        <h2 id="join-heading" className="h-section">Start earning today</h2>
        <p className="mx-auto mb-8 mt-4 max-w-[44ch] text-[17px] leading-relaxed text-muted">
          Get your link and code, share them, and earn on every qualifying order.
        </p>
        <Join />
      </section>

      <section className="bg-ground" aria-labelledby="how-heading">
        <div className="wrap py-16 md:py-20">
          <h2 id="how-heading" className="h-section text-center">How it works</h2>
          <ol className="aff-steps">
            {STEPS.map(([title, text], index) => (
              <li key={title}>
                <span className="aff-step-mark tnum" aria-hidden="true">{index + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap py-16 md:py-20" aria-labelledby="affiliate-faq">
        <h2 id="affiliate-faq" className="h-section mb-8 text-center">Frequently asked questions</h2>
        <div className="mx-auto max-w-3xl border-t border-ink/10">
          {QUESTIONS.map(([question, answer]) => (
            <details key={question} className="question">
              <summary>
                {question}
                <Plus size={18} aria-hidden="true" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="wrap pb-14 md:pb-20" aria-labelledby="start-heading">
        <div className="aff-close">
          <h2 id="start-heading">Ready to partner with us?</h2>
          <p>{INSTANT_APPROVAL ? "Free to join, with instant approval." : "Free to join."}</p>
          <Join />
        </div>
        <p className="aff-small mt-5 text-center">
          Qualifying purchases only. Memberships excluded. <a href={AFFILIATE.terms} className="underline underline-offset-2">Affiliate terms</a>
        </p>
      </section>
    </>
  );
}
