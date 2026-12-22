import React, { useEffect, useState } from "react";
import { ArrowUpRight, Check, Coins, Copy, Gift, Hash, Mail, MessageSquare, MousePointerClick, Share2, ShoppingBag, Sparkles, Trophy } from "lucide-react";

/*
 * "Refer & Earn" and "Peak Lab Rewards" in the account, as the Peak Lab Credit plugin
 * shows them on WordPress (its account tab and dashboard card): the same code, figures,
 * steps, fine print, stats and recent referrals, read through our companion plugin
 * (/api/account/referral, /api/account/rewards). The wording of the offer is the
 * plugin's own; the layout is the storefront's.
 */

async function read(action) {
  const res = await fetch(`/api/account/${action}`, { credentials: "same-origin", cache: "no-store" }).catch(() => null);
  return res ? res.json().catch(() => ({})) : {};
}

function useAccountData(action, key) {
  const [state, setState] = useState({ loading: true, data: null });
  useEffect(() => {
    let alive = true;
    read(action).then((body) => alive && setState({ loading: false, data: body[key] || null }));
    return () => {
      alive = false;
    };
  }, [action, key]);
  return state;
}

const num = (n) => Number(n || 0).toLocaleString("en-US");
const usd = (n) => `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (iso) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "–");
const dayMonth = (iso) => (iso ? new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long" }) : "");

/* ---------- the share box (the plugin's code hero and share row) ---------- */

function useCopied() {
  const [copied, setCopied] = useState("");
  const copy = async (what, text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = Object.assign(document.createElement("textarea"), { value: text });
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(what);
    setTimeout(() => setCopied(""), 1800);
  };
  return [copied, copy];
}

export function ShareBox({ referral, compact = false }) {
  const [copied, copy] = useCopied();
  const [native, setNative] = useState(false);
  useEffect(() => setNative(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);
  const text = `Get $${referral.discount} off your first order at Peak Lab Peptides`;
  const shown = referral.link.replace(/^https?:\/\//, "").replace(/\/r\/.*$/, "/r/").toLowerCase() + referral.code;
  const share = () => navigator.share({ title: "Peak Lab Peptides", text, url: referral.link }).catch(() => {});

  return (
    <div className={`refer-share${compact ? " is-compact" : ""}`}>
      <button type="button" className="refer-code" onClick={() => copy("link", referral.link)} aria-label={`Copy referral link for ${referral.code}`}>
        <span className="refer-code-label">Your code</span>
        <span className="refer-code-value">{referral.code}</span>
        <span className="refer-code-hint">
          {copied === "link" ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          {copied === "link" ? "Link copied" : shown}
        </span>
      </button>
      <div className="refer-actions">
        {native ? (
          <button type="button" className="btn btn-ink" onClick={share}>
            <Share2 size={16} aria-hidden="true" /> Share
          </button>
        ) : (
          <button type="button" className="btn btn-ink" onClick={() => copy("link", referral.link)}>
            {copied === "link" ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copied === "link" ? "Copied" : "Copy link"}
          </button>
        )}
        <button type="button" className="btn btn-line" onClick={() => copy("code", referral.code)}>
          {copied === "code" ? <Check size={16} aria-hidden="true" /> : <Hash size={16} aria-hidden="true" />}
          {copied === "code" ? "Copied" : "Copy code"}
        </button>
        {!compact && (
          <>
            <a className="refer-round" href={`sms:?&body=${encodeURIComponent(`${text}: ${referral.link}`)}`} aria-label="Send by text message">
              <MessageSquare size={17} aria-hidden="true" />
            </a>
            <a className="refer-round" href={`mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(`${text}: ${referral.link}`)}`} aria-label="Send by email">
              <Mail size={17} aria-hidden="true" />
            </a>
          </>
        )}
      </div>
    </div>
  );
}

function Notice({ icon: Icon, title, text, href, action }) {
  return (
    <div className="rounded-xl border border-dashed border-blue-deep/30 bg-ground px-5 py-10 text-center">
      <Icon className="mx-auto text-blue-deep" size={34} aria-hidden="true" />
      <h3 className="mt-4 font-display text-[21px] font-bold tracking-[-0.02em]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md leading-relaxed text-muted">{text}</p>
      {href && (
        <a href={href} className="btn btn-ink mt-5 h-11">
          {action}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

const Loading = ({ what }) => (
  <section className="account-card p-5 sm:p-7" aria-busy="true">
    <p className="text-muted">Loading your {what}…</p>
  </section>
);

/* ---------- Refer & Earn ---------- */

export function ReferPanel() {
  const { loading, data: r } = useAccountData("referral", "referral");
  if (loading) return <Loading what="referral link" />;
  if (!r?.available) {
    return (
      <section className="account-card p-5 sm:p-7">
        <h2 className="account-title">Refer &amp; Earn</h2>
        <div className="mt-6">
          <Notice icon={Gift} title="Your referral link will show here soon" text="Give friends $25 off their first order and earn Peak Lab Rewards for each one." href="/rewards" action="About Peak Lab Rewards" />
        </div>
      </section>
    );
  }
  if (!r.enabled) {
    return (
      <section className="account-card p-5 sm:p-7">
        <h2 className="account-title">Refer &amp; Earn</h2>
        <div className="mt-6">
          <Notice icon={Gift} title="Refer & Earn is paused" text="The referral program isn't running right now. Rewards you have already earned stay in your account." href="/account/rewards" action="See your Rewards" />
        </div>
      </section>
    );
  }

  const active = r.stats.clicks > 0 || r.stats.orders > 0;
  return (
    <>
      <section className="refer-hero">
        <span className="refer-hero-glow" aria-hidden="true" />
        <div className="refer-hero-copy">
          <p className="refer-eyebrow">
            <Gift size={15} aria-hidden="true" /> Refer &amp; Earn
          </p>
          <h2>
            Give ${r.discount}. Get ${r.worth}.
          </h2>
          <p className="refer-sub">
            Your friend gets ${r.discount} off their first order. You get {num(r.reward)} Peak Lab Rewards when it completes.
          </p>
        </div>
        <ShareBox referral={r} />
      </section>

      <section className="account-card p-5 sm:p-7">
        <p className="refer-label">How it works</p>
        <ol className="refer-steps">
          <li>
            <span className="refer-step-num">1</span>
            <span>Send your code to a friend who hasn't ordered from us before.</span>
          </li>
          <li>
            <span className="refer-step-num">2</span>
            <span>
              They get ${r.discount} off automatically at checkout on orders of ${r.minimum} or more.
            </span>
          </li>
          <li>
            <span className="refer-step-num">3</span>
            <span>Once their order completes, {num(r.reward)} Peak Lab Rewards land in your account.</span>
          </li>
        </ol>
        <p className="refer-fine">
          Unlimited rewards available. {num(r.reward)} Peak Lab Rewards are worth ${r.worth} at checkout and expire {r.expiryDays} days after they're issued.
          {r.termsUrl && (
            <>
              {" "}
              <a href={r.termsUrl} target="_blank" rel="noopener noreferrer">
                Program terms
              </a>
            </>
          )}
        </p>
      </section>

      <section className="account-card p-5 sm:p-7">
        <h2 className="account-title">Your referrals</h2>
        {active ? (
          <div className="refer-stats">
            {[
              [MousePointerClick, num(r.stats.clicks), "Clicks"],
              [ShoppingBag, num(r.stats.orders), "Orders"],
              [Trophy, num(r.stats.points), "Rewards earned"],
            ].map(([Icon, value, name]) => (
              <div key={name} className="refer-stat">
                <Icon size={18} className="text-blue-deep" aria-hidden="true" />
                <b>{value}</b>
                <span>{name}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-muted">Stats appear here once your first friend clicks</p>
        )}

        {r.recent.length > 0 && (
          <div className="mt-6 overflow-x-auto">
            <table className="refer-table">
              <thead>
                <tr>
                  <th>Friend</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {r.recent.map((row, i) => (
                  <tr key={i}>
                    <td>{row.friend}</td>
                    <td>
                      <span className={`refer-status${row.status === "Rewarded" ? " is-done" : ""}`}>{row.status}</span>
                    </td>
                    <td>{day(row.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

/* ---------- Peak Lab Rewards ---------- */

/* The plugin's one line under the balance: expiry first, then the distance to the minimum. */
function contextLine(w) {
  if (!w || w.points <= 0) return "";
  if (w.expiringSoon) return `${num(w.expiringSoon.points)} Rewards expire ${dayMonth(w.expiringSoon.date)}`;
  if (w.points < w.minRedeem) return `${num(w.minRedeem - w.points)} more to reach the ${num(w.minRedeem)} minimum`;
  return "Ready to use at checkout";
}

function Balance({ w, children }) {
  const line = contextLine(w);
  const progress = Math.min(100, (w.points / w.minRedeem) * 100);
  return (
    <section className="rewards-hero">
      <span className="refer-hero-glow" aria-hidden="true" />
      <div className="rewards-hero-top">
        <div>
          <p className="refer-eyebrow">
            <Sparkles size={15} aria-hidden="true" /> Peak Lab Rewards
          </p>
          <p className="rewards-balance">
            {num(w.points)}
            <span>Rewards</span>
          </p>
          <p className="rewards-worth">Worth {usd(w.dollars)} at checkout</p>
        </div>
        <span className="rewards-coin" aria-hidden="true">
          <Coins size={34} strokeWidth={1.6} />
        </span>
      </div>
      {line && <p className="rewards-line">{line}</p>}
      {w.points > 0 && w.points < w.minRedeem && (
        <div className="rewards-track-bar" role="progressbar" aria-label="Rewards toward the minimum" aria-valuemin={0} aria-valuemax={w.minRedeem} aria-valuenow={w.points}>
          <span style={{ width: `${progress}%` }} />
        </div>
      )}
      {children}
    </section>
  );
}

const ENTRY = { active: "Available", used: "Used", expired: "Expired" };

export function RewardsPanel() {
  const { loading, data: w } = useAccountData("rewards", "rewards");
  if (loading) return <Loading what="Rewards" />;
  if (!w?.available) {
    return (
      <section className="account-card p-5 sm:p-7">
        <h2 className="account-title">Peak Lab Rewards</h2>
        <div className="mt-6">
          <Notice icon={Coins} title="Your balance will show here soon" text="Rewards still apply themselves at checkout once you reach 1,000 Rewards." href="/rewards" action="How Rewards work" />
        </div>
      </section>
    );
  }

  return (
    <>
      <Balance w={w}>
        {w.points <= 0 && w.entries.length === 0 && (
          <p className="rewards-line">
            No Rewards yet. Earn 500 Rewards per $100 spent via Zelle, or 200 Rewards per $100 on all other orders. Applied automatically at checkout once you reach 1,000 Rewards.
          </p>
        )}
      </Balance>

      <section className="account-card p-5 sm:p-7">
        <p className="refer-label">How to earn</p>
        <div className="rewards-earn">
          {[
            ["Purchase via Zelle", "500 Rewards per $100"],
            ["Purchase via credit card", "200 Rewards per $100"],
            ["Refer a friend", "2,500 Rewards per first order", "/account/refer"],
          ].map(([name, rate, href]) => {
            const body = (
              <>
                <span className="font-semibold">{name}</span>
                <span className="text-blue-deep">{rate}</span>
              </>
            );
            return href ? (
              <a key={name} href={href} className="rewards-earn-row is-link">
                <span className="font-semibold">{name}</span>
                <span className="inline-flex items-center gap-2 text-blue-deep">
                  {rate}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </span>
              </a>
            ) : (
              <div key={name} className="rewards-earn-row">
                {body}
              </div>
            );
          })}
        </div>
        <p className="refer-fine">
          100 Peak Lab Rewards = $1.00 · Minimum {num(w.minRedeem)} Rewards to redeem · Rewards expire 90 days after earning. Rewards apply automatically at checkout once you reach {num(w.minRedeem)} Rewards. No code needed.
        </p>
      </section>

      {w.entries.length > 0 && (
        <section className="account-card p-5 sm:p-7">
          <h2 className="account-title">History</h2>
          <div className="mt-5 overflow-x-auto">
            <table className="refer-table">
              <thead>
                <tr>
                  <th>Earned</th>
                  <th>Rewards</th>
                  <th>Order</th>
                  <th>Left</th>
                  <th>Expires</th>
                </tr>
              </thead>
              <tbody>
                {w.entries.map((e, i) => (
                  <tr key={i}>
                    <td>{day(e.earned)}</td>
                    <td className="font-semibold">+{num(e.points)}</td>
                    <td>{e.order ? `#${e.order}` : "–"}</td>
                    <td>{e.status === "active" ? num(e.remaining) : <span className="refer-status">{ENTRY[e.status]}</span>}</td>
                    <td>{e.status === "active" ? day(e.expires) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

/* ---------- the dashboard card (the plugin's own card on the account dashboard) ---------- */

export function RewardsCard() {
  const rewards = useAccountData("rewards", "rewards");
  const referral = useAccountData("referral", "referral");
  const w = rewards.data;
  const r = referral.data;
  if (rewards.loading || referral.loading) return null;
  if (!w?.available && !r?.available) return null;
  const balance = w?.available ? w : { points: 0, dollars: 0, minRedeem: 1000 };
  const active = r?.enabled && (r.stats.clicks > 0 || r.stats.orders > 0);
  return (
    <Balance w={balance}>
      {r?.enabled && (
        <div className="rewards-offer">
          <p className="rewards-offer-title">
            Give ${r.discount}. Get ${r.worth}.
          </p>
          <p className="rewards-offer-sub">
            Earn {num(r.reward)} Peak Lab Rewards for every friend who orders. They get ${r.discount} off their first order of ${r.minimum} or more.
          </p>
          <ShareBox referral={r} compact />
        </div>
      )}
      <p className="rewards-links">
        <a href="/rewards">How it works</a>
        {active && (
          <>
            {" · "}
            <a href="/account/refer">Your referrals</a>
          </>
        )}
      </p>
    </Balance>
  );
}
