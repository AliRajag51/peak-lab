import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  CircleX,
  ClipboardCheck,
  Gift,
  Infinity as Lifetime,
  LayoutDashboard,
  Link2,
  LogIn,
  UserRoundPlus,
  Wallet,
} from "lucide-react";
import { AFFILIATE, COMMISSION_TIERS, commissionFor, commissionTier } from "../data/affiliate";
import { EMAIL, Questions, Ridges } from "../components/PageKit";
import { Field } from "./AccountPages";
import { Quotes } from "./CompanyPages";
import { navigate } from "../router";

const dollars = (value) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/* ---- the program page ---- */

const MAX_SALES = 30000;

function Calculator() {
  const [sales, setSales] = useState(2500);
  const current = commissionTier(sales);
  return (
    <aside className="aff-calc" aria-labelledby="calc-heading">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
        <strong className="aff-rate whitespace-nowrap">15–25%</strong>
        <span className="leading-snug text-muted">lifetime commission on qualifying sales</span>
      </p>
      <ul className="mt-5 text-[14.5px]" aria-label="Commission tiers">
        {COMMISSION_TIERS.map((tier) => (
          <li
            key={tier.from}
            className={`flex justify-between gap-3 py-1 ${tier === current ? "font-bold" : "text-muted"}`}
          >
            <span className="tnum">{tier.label} in monthly sales</span>
            <span className="tnum">{tier.percent}%</span>
          </li>
        ))}
      </ul>
      <h2 id="calc-heading" className="mt-6 font-semibold">What could you earn?</h2>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <label htmlFor="aff-sales" className="text-[14.5px] text-muted">
          Monthly referral sales
        </label>
        <strong className="tnum text-lg">{dollars(sales)}</strong>
      </div>
      <input
        id="aff-sales"
        type="range"
        min="0"
        max={MAX_SALES}
        step="100"
        value={sales}
        onChange={(event) => setSales(Number(event.target.value))}
        style={{ "--fill": `${(sales / MAX_SALES) * 100}%` }}
        className="calc mt-2"
      />
      <output htmlFor="aff-sales" className="aff-estimate">
        <span>You'd earn each month</span>
        <strong className="tnum">{dollars(commissionFor(sales))}</strong>
      </output>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        An illustration, not guaranteed earnings. Each rate applies to the sales within its
        tier, and tiers restart every month. Memberships are excluded.
      </p>
    </aside>
  );
}

const REASONS = [
  [Lifetime, "15–25% commission on every sale (lifetime)", "Start each month at 15%, then move up to 20% after $5,000 and 25% after $20,000 in referral sales that month. Earn on qualifying purchases made through your referral link or code for as long as the referred customer remains a customer. No cap."],
  [Wallet, "Monthly payouts", "Commissions are paid monthly. Track referrals, earnings, and payouts in your affiliate dashboard."],
  [Gift, "Give 10% off to your referrals (first order)", "Your referrals receive 10% off their first order through your link/code. Strong offer, easy to share."],
];

const STEPS = [
  [UserRoundPlus, "Apply", "Register for free and get approved to start earning.", "Apply now", AFFILIATE.register],
  [Link2, "Get your link & code", "After you join, copy your unique referral link and discount code.", "Affiliate login", AFFILIATE.login],
  [LayoutDashboard, "Share & get paid", "Send traffic to Peak Lab. Your referrals receive 10% off their first order, and you earn 15–25% lifetime commission on qualifying sales with monthly payouts.", "Open dashboard", AFFILIATE.area],
];

export function AffiliatesPage() {
  return (
    <>
      <header className="page-head aff-hero">
        <Ridges />
        <div className="wrap">
          <div>
            <h1>Earn 15–25% on Every Sale — Join the Peak Lab Affiliate Program</h1>
            <p className="page-head-text">
              Share Peak Lab with researchers and labs. Your referrals get 10% off their
              first order through your link/code. You earn a 15–25% commission for life on
              qualifying sales, with monthly payouts. Free to join.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={AFFILIATE.register} className="btn btn-white min-h-[48px]">
                Become an Affiliate <ArrowRight size={17} aria-hidden="true" />
              </a>
              <a href={AFFILIATE.login} className="btn btn-ghost-light min-h-[48px]">
                <LogIn size={17} aria-hidden="true" /> Affiliate login
              </a>
            </div>
            <p className="mt-5 text-[15px] text-white/80">
              Already have an account?{" "}
              <a href={AFFILIATE.area} className="text-link">Log in to your affiliate dashboard</a>
            </p>
          </div>
          <Calculator />
        </div>
      </header>

      <section className="wrap py-14 md:py-20" aria-labelledby="why-heading">
        <div className="max-w-[640px]">
          <h2 id="why-heading" className="h-section">Why Partner With Peak Lab</h2>
          <p className="mt-3 text-[16.5px] leading-relaxed text-muted">
            Built for researchers who share. Refer with confidence—earn 15–25% lifetime
            commission and get paid monthly.
          </p>
        </div>
        <ul className="aff-reasons">
          {REASONS.map(([Icon, title, text]) => (
            <li key={title}>
              <Icon size={30} strokeWidth={1.7} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[14.5px] text-muted">
          Terms apply. Commission on qualifying purchases only. Memberships excluded.
        </p>
      </section>

      <section className="bg-ground" aria-labelledby="how-heading">
        <div className="wrap py-14 md:py-20">
          <h2 id="how-heading" className="h-section">How It Works</h2>
          <ol className="aff-steps">
            {STEPS.map(([Icon, title, text, action, href], index) => (
              <li key={title}>
                <span className="aff-step-mark tnum">{index + 1}</span>
                <div>
                  <h3>
                    <Icon size={20} aria-hidden="true" /> {title}
                  </h3>
                  <p>{text}</p>
                  <a href={href} className="text-link inline-flex items-center gap-1.5">
                    {action} <ArrowRight size={15} aria-hidden="true" />
                  </a>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-[14.5px] text-muted">
            Terms apply. Commission on qualifying purchases only. Memberships excluded. See
            full <a href={AFFILIATE.terms} className="text-link">Terms & Conditions</a>.
          </p>
        </div>
      </section>

      <section className="wrap grid gap-4 py-14 md:py-20 lg:grid-cols-2" aria-label="What you get and what we ask">
        <div className="aff-kit">
          <h2>Your Affiliate Starter Kit</h2>
          <ul>
            {[
              "Referral link + discount code",
              "Message guidelines (research-use-only positioning)",
              "Dashboard tracking and monthly payouts",
            ].map((item) => (
              <li key={item}>
                <Check size={19} strokeWidth={2.6} aria-hidden="true" /> {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="aff-kit" data-rules>
          <h2>Prohibited Claims & Conduct</h2>
          <ul>
            {[
              "Make Human or Medical Claims",
              "Imply Human Use or Administration",
              "Represent a Clinical Relationship",
              "Use Company Branding Improperly",
            ].map((item) => (
              <li key={item}>
                <CircleX size={19} aria-hidden="true" /> {item}
              </li>
            ))}
          </ul>
          <a href={`${AFFILIATE.terms}#4-prohibited-claims-conduct`} className="text-link">
            Read the full rules
          </a>
        </div>
      </section>

      <div className="bg-ground">
        <Quotes
          title="What Affiliates Say"
          items={[
            ['"Since joining Peak Lab\'s affiliate program, I\'ve been able to turn referrals into monthly commissions. The workflow is simple, and payouts help me plan."', "— James P., Researcher"],
            ['"The team is responsive, and the affiliate dashboard makes it easy to track results. I share Peak Lab with confidence knowing the messaging stays research-focused."', "— Sarah T., Researcher"],
          ]}
        />
      </div>

      <Questions
        title="Frequently Asked Questions"
        items={[
          ["How much can I earn?", "Your rate depends on your referral sales each month: 15% on the first $5,000, 20% from $5,000 to $20,000, and 25% above $20,000. Tiers restart every month. You earn commission on every qualifying purchase made through your referral link or code for as long as the referred customer remains a customer. There's no cap on earnings. Memberships are excluded."],
          ["When do I get paid?", "Commissions are paid monthly. Payout details and thresholds are in the affiliate dashboard and Terms & Conditions."],
          ["Who can join?", "Researchers, educators, labs, and content creators who can refer audiences interested in research-grade peptides are welcome to apply. Accounts are subject to approval."],
          ["What can I share?", "Use your unique referral link and/or discount code. Share via your site, email, or social. Keep all messaging compliant with our research-use-only positioning (no human consumption or therapeutic claims)."],
          ["How long does commission last?", "Commission lasts for life on qualifying purchases from your referred customers. Terms apply and memberships are excluded."],
          ["Can I promote on social media?", "Yes. We encourage you to share through your link/code and keep your messaging compliant with our research-use-only positioning. Avoid any claims intended for human consumption or therapeutic outcomes."],
        ]}
      />

      <section className="wrap pb-14 md:pb-20" aria-labelledby="start-heading">
        <div className="aff-close">
          <Ridges />
          <h2 id="start-heading">Start Earning Today</h2>
          <p>
            Join free. Share your link. Earn 15–25% lifetime commission on qualifying sales
            with monthly payouts.
          </p>
          <div className="flex flex-wrap gap-3">
            <a href={AFFILIATE.register} className="btn btn-white min-h-[48px]">Become an Affiliate</a>
            <a href={AFFILIATE.area} className="btn btn-ghost-light min-h-[48px]">Log in to affiliate dashboard</a>
          </div>
        </div>
      </section>
    </>
  );
}
