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
import { AFFILIATE, COMMISSION } from "../data/affiliate";
import { EMAIL, Questions, Ridges } from "../components/PageKit";
import { Field } from "./AccountPages";
import { Quotes } from "./CompanyPages";
import { navigate } from "../router";
import { affiliateSession } from "./AffiliateArea";

const dollars = (value) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/* ---- the program page ---- */

function Calculator() {
  const [sales, setSales] = useState(2500);
  return (
    <aside className="aff-calc" aria-labelledby="calc-heading">
      <p className="flex items-baseline gap-3">
        <strong className="aff-rate">15%</strong>
        <span className="leading-snug text-muted">lifetime commission on qualifying sales</span>
      </p>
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
        max="10000"
        step="100"
        value={sales}
        onChange={(event) => setSales(Number(event.target.value))}
        style={{ "--fill": `${sales / 100}%` }}
        className="calc mt-2"
      />
      <output htmlFor="aff-sales" className="aff-estimate">
        <span>You'd earn each month</span>
        <strong className="tnum">{dollars(sales * COMMISSION)}</strong>
      </output>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        An illustration, not guaranteed earnings. Memberships are excluded.
      </p>
    </aside>
  );
}

const REASONS = [
  [Lifetime, "15% commission on every sale (lifetime)", "Earn 15% on qualifying purchases made through your referral link or code for as long as the referred customer remains a customer. No cap."],
  [Wallet, "Monthly payouts", "Commissions are paid monthly. Track referrals, earnings, and payouts in your affiliate dashboard."],
  [Gift, "Give 10% off to your referrals (first order)", "Your referrals receive 10% off their first order through your link/code. Strong offer, easy to share."],
];

const STEPS = [
  [UserRoundPlus, "Apply", "Register for free and get approved to start earning.", "Apply now", AFFILIATE.register],
  [Link2, "Get your link & code", "After you join, copy your unique referral link and discount code.", "Affiliate login", AFFILIATE.login],
  [LayoutDashboard, "Share & get paid", "Send traffic to Peak Lab. Your referrals receive 10% off their first order, and you earn 15% lifetime commission on qualifying sales with monthly payouts.", "Open dashboard", AFFILIATE.area],
];

export function AffiliatesPage() {
  return (
    <>
      <header className="page-head aff-hero">
        <Ridges />
        <div className="wrap">
          <div>
            <h1>Earn 15% on Every Sale — Join the Peak Lab Affiliate Program</h1>
            <p className="page-head-text">
              Share Peak Lab with researchers and labs. Your referrals get 10% off their
              first order through your link/code. You earn a 15% commission for life on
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
            Built for researchers who share. Refer with confidence—earn 15% lifetime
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
          ["How much can I earn?", "You earn 15% commission on every qualifying purchase made through your referral link or code for as long as the referred customer remains a customer. There's no cap on earnings. Memberships are excluded."],
          ["When do I get paid?", "Commissions are paid monthly. Payout details and thresholds are in the affiliate dashboard and Terms & Conditions."],
          ["Who can join?", "Researchers, educators, labs, and content creators who can refer audiences interested in research-grade peptides are welcome to apply. Accounts are subject to approval."],
          ["What can I share?", "Use your unique referral link and/or discount code. Share via your site, email, or social. Keep all messaging compliant with our research-use-only positioning (no human consumption or therapeutic claims)."],
          ["How long does commission last?", "15% commission lasts for life on qualifying purchases from your referred customers. Terms apply and memberships are excluded."],
          ["Can I promote on social media?", "Yes. We encourage you to share through your link/code and keep your messaging compliant with our research-use-only positioning. Avoid any claims intended for human consumption or therapeutic outcomes."],
        ]}
      />

      <section className="wrap pb-14 md:pb-20" aria-labelledby="start-heading">
        <div className="aff-close">
          <Ridges />
          <h2 id="start-heading">Start Earning Today</h2>
          <p>
            Join free. Share your link. Earn 15% lifetime commission on qualifying sales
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

/* ---- apply and log in ---- */

// Brand panel on one side, the form on the other.
function Doorway({ title, text, points, children }) {
  return (
    <div className="bg-ground">
      <div className="wrap py-8 md:py-14">
        <div className="aff-door">
          <div className="aff-door-side">
            <Ridges />
            <a href={AFFILIATE.program} className="text-link">Affiliate Program</a>
            <h1>{title}</h1>
            <p>{text}</p>
            <ul>
              {points.map((point) => (
                <li key={point}>
                  <Check size={18} strokeWidth={2.6} aria-hidden="true" /> {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="p-6 sm:p-10">{children}</div>
        </div>
      </div>
    </div>
  );
}

const PERKS = ["15% lifetime commission", "Monthly payouts", "10% off first order for referrals"];

function Received() {
  return (
    <div>
      <span className="grid size-14 place-items-center rounded-2xl bg-soft text-blue-deep">
        <ClipboardCheck size={28} aria-hidden="true" />
      </span>
      <h2 className="account-title mt-5 sm:!text-[30px]">Waiting for approval</h2>
      <p className="mt-2 leading-relaxed text-muted">
        This is the screen an applicant sees while the team reviews their application.
      </p>
      <ol className="track mt-7">
        {[
          ["Application sent", "Your details are with the Peak Lab team."],
          ["In review", "Each application is checked before access is given."],
          ["Approved", "Your link, code and dashboard are ready."],
        ].map(([title, text], index) => (
          <li key={title} data-done={index === 0 || undefined} aria-current={index === 1 ? "step" : undefined}>
            <span className="track-icon aff-track tnum">{index === 0 ? <Check size={18} aria-hidden="true" /> : index + 1}</span>
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="preview-note mt-7">
        Preview: nothing was sent. Applications start working once the affiliate system is connected.
      </p>
      <button
        type="button"
        className="btn btn-ink mt-5 min-h-[48px]"
        onClick={() => {
          affiliateSession.start();
          navigate(AFFILIATE.area);
        }}
      >
        See the dashboard <ArrowRight size={17} aria-hidden="true" />
      </button>
    </div>
  );
}

export function AffiliateRegisterPage() {
  const [sent, setSent] = useState(false);
  return (
    <Doorway
      title="Become an Affiliate"
      text="Register for free and get approved to start earning."
      points={PERKS}
    >
      {sent ? (
        <Received />
      ) : (
        <>
          <h2 className="account-title sm:!text-[30px]">Your application</h2>
          <p className="mt-2 text-muted">
            Already approved?{" "}
            <a href={AFFILIATE.login} className="text-link">Log in</a>
          </p>
          <form
            className="mt-7 grid gap-5 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              setSent(true);
              window.scrollTo({ top: 0, behavior: "instant" });
            }}
          >
            <Field label="First name" name="first" autoComplete="given-name" />
            <Field label="Last name" name="last" autoComplete="family-name" />
            <div className="sm:col-span-2">
              <Field label="Email" name="email" type="email" autoComplete="email" />
            </div>
            <div className="sm:col-span-2">
              <Field label="Password" name="password" type="password" minLength={8} autoComplete="new-password" />
            </div>
            <div className="sm:col-span-2">
              <Field label="Website or social profile" name="site" placeholder="https:// or @handle" />
            </div>
            <label className="account-field sm:col-span-2">
              <span>How will you promote Peak Lab?</span>
              <textarea name="plan" rows={4} required minLength={10} />
            </label>
            <label className="flex items-start gap-3 text-[14.5px] leading-relaxed sm:col-span-2">
              <input type="checkbox" required className="mt-1 size-[18px] shrink-0 accent-blue-deep" />
              <span>
                I understand all products are for research use only, and I agree to the{" "}
                <a href={AFFILIATE.terms} target="_blank" className="text-link">affiliate terms</a>.
              </span>
            </label>
            <div className="sm:col-span-2">
              <button type="submit" className="btn btn-ink min-h-[50px] w-full sm:w-auto sm:!px-9">
                Submit application <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </form>
        </>
      )}
    </Doorway>
  );
}

export function AffiliateLoginPage() {
  return (
    <Doorway
      title="Welcome back."
      text="Track referrals, earnings, and payouts in your affiliate dashboard."
      points={PERKS}
    >
      <h2 className="account-title sm:!text-[30px]">Affiliate login</h2>
      <p className="mt-2 text-muted">For approved affiliates.</p>
      <form
        className="mt-7 space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          affiliateSession.start();
          navigate(AFFILIATE.area);
        }}
      >
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button type="submit" className="btn btn-ink min-h-[50px] !px-9">
            Log in <LogIn size={17} aria-hidden="true" />
          </button>
          <a href="/account/lost-password" className="font-semibold hover:text-blue-deep">Forgot password?</a>
        </div>
      </form>
      <p className="preview-note mt-7">
        Preview: logins aren't connected yet, so any details open a sample dashboard.
      </p>
      <p className="mt-7 border-t border-ink/10 pt-6 text-muted">
        Not an affiliate yet?{" "}
        <a href={AFFILIATE.register} className="text-link">Apply to join</a>. Questions? Email{" "}
        <a href={`mailto:${EMAIL}`} className="text-link break-words">{EMAIL}</a>
      </p>
    </Doorway>
  );
}
