import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CircleCheck,
  Clock3,
  Copy,
  Download,
  Image as ImageIcon,
  LayoutDashboard,
  Link2,
  LogOut,
  Mail,
  MessageSquare,
  MousePointerClick,
  ReceiptText,
  UserRound,
  Wallet,
} from "lucide-react";
import {
  AFFILIATE,
  SAMPLE,
  commissions,
  months,
  nextPayout,
  payouts,
  totals,
  visits,
} from "../data/affiliate";
import { money, products } from "../data/products";
import { navigate } from "../router";
import { EMAIL } from "../components/PageKit";
import { Field, Panel, Submit } from "./AccountPages";
import { AffiliateLoginPage } from "./AffiliatePages";
import NotFound from "./NotFound";

/* The affiliate dashboard: the same sections the affiliate plugin has, filled
   with sample figures until it is connected. */

const KEY = "peak-preview-affiliate";
export const affiliateSession = {
  active: () => {
    try {
      return sessionStorage.getItem(KEY) === "1";
    } catch {
      return false;
    }
  },
  start: () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      // Storage blocked: the dashboard asks for a login again.
    }
  },
  end: () => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      // Nothing was stored.
    }
  },
};

const NAV = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["links", "Links & code", Link2],
  ["commissions", "Commissions", ReceiptText],
  ["visits", "Visits", MousePointerClick],
  ["payouts", "Payouts", Wallet],
  ["creatives", "Creatives", ImageIcon],
  ["profile", "Profile", UserRound],
];

const day = (date) => date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const monthName = (date, month = "short") => date.toLocaleDateString("en-US", { month });
const refLink = (path = "/") => `${location.origin}${path}?ref=${SAMPLE.code}`;

function CopyButton({ text, label, className = "btn-ink" }) {
  const [state, setState] = useState("");
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("Copied");
    } catch {
      setState("Select and copy");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState(""), 2000);
  };
  return (
    <button type="button" onClick={copy} className={`btn ${className}`}>
      {state === "Copied" ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      <span aria-live="polite">{state || label}</span>
    </button>
  );
}

function Status({ value }) {
  const Icon = value === "Pending" ? Clock3 : value === "Approved" ? Check : CircleCheck;
  return (
    <span className="aff-status" data-status={value}>
      <Icon size={14} strokeWidth={2.4} aria-hidden="true" /> {value}
    </span>
  );
}

// Columns: [heading, cell, right aligned]. Rows stack into cards on phones.
function Table({ caption, columns, rows, rowKey }) {
  return (
    <table className="aff-table">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {columns.map(([heading, , right]) => (
            <th key={heading} scope="col" className={right ? "text-right" : undefined}>{heading}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={rowKey ? rowKey(row) : index}>
            {columns.map(([heading, cell, right]) => (
              <td key={heading} data-label={heading} className={right ? "tnum text-right" : undefined}>
                <span>{cell(row)}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const COMMISSION_COLUMNS = [
  ["Order", (row) => <strong className="tnum">#{row.id}</strong>],
  ["Date", (row) => day(row.date)],
  ["Product", (row) => row.product],
  ["Sale", (row) => money(row.sale), true],
  ["Commission", (row) => <strong>{money(row.amount)}</strong>, true],
  ["Status", (row) => <Status value={row.status} />],
];

function EarningsChart() {
  const top = Math.max(...months.map((month) => month.amount));
  // Round the scale up to a clean step so the gridlines read easily.
  const step = [10, 20, 25, 50, 100, 200, 250, 500].find((size) => size * 4 >= top) || Math.ceil(top / 4);
  const scale = step * 4;
  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <strong className="account-title !text-[21px]">Commission by month</strong>
        <span className="text-[13.5px] text-muted">Sample figures</span>
      </figcaption>
      <div className="aff-chart">
        <div className="aff-grid" aria-hidden="true">
          {[4, 3, 2, 1, 0].map((line) => (
            <span key={line} className="tnum">${line * step}</span>
          ))}
        </div>
        <ul>
          {months.map(({ date, amount, orders }) => (
            <li key={date.getTime()}>
              <button
                type="button"
                className="aff-bar"
                style={{ "--h": `${(amount / scale) * 100}%` }}
                data-label-on={amount === top || undefined}
                aria-label={`${monthName(date, "long")}: ${money(amount)} from ${orders} ${orders === 1 ? "order" : "orders"}`}
              >
                <span className="aff-tip tnum">
                  <strong>{money(amount)}</strong>
                  <small>{orders} {orders === 1 ? "order" : "orders"}</small>
                </span>
              </button>
              <span className="text-[13.5px] text-muted">{monthName(date)}</span>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}

function ShareCard() {
  return (
    <section className="aff-share" aria-label="Your code and link">
      <div>
        <p>Your discount code</p>
        <strong className="aff-code">{SAMPLE.code}</strong>
        <p>10% off your referral's first order</p>
        <CopyButton text={SAMPLE.code} label="Copy code" className="btn-white mt-4" />
      </div>
      <div className="min-w-0">
        <p>Your referral link</p>
        <input readOnly value={refLink()} aria-label="Your referral link" onFocus={(event) => event.target.select()} />
        <div className="mt-4 flex flex-wrap gap-2.5">
          <CopyButton text={refLink()} label="Copy link" className="btn-white" />
          <a className="btn btn-ghost-light" href={`mailto:?subject=Peak%20Lab%20Peptides&body=${encodeURIComponent(refLink())}`}>
            <Mail size={16} aria-hidden="true" /> Email
          </a>
          <a className="btn btn-ghost-light" href={`sms:?&body=${encodeURIComponent(refLink())}`}>
            <MessageSquare size={16} aria-hidden="true" /> Text
          </a>
        </div>
      </div>
    </section>
  );
}

function Dashboard() {
  return (
    <>
      <section className="account-card p-5 sm:p-7" aria-label="Your earnings">
        <div className="aff-earnings">
          <div>
            <p className="text-muted">Ready to be paid</p>
            <p className="aff-balance tnum">{money(totals.approved)}</p>
            <p className="text-[14.5px] text-muted">
              Next payout {day(nextPayout)}.{" "}
              <a href={`${AFFILIATE.area}/payouts`} className="text-link">See payouts</a>
            </p>
          </div>
          <dl>
            <div><dt>Pending</dt><dd className="tnum">{money(totals.pending)}</dd></div>
            <div><dt>Paid so far</dt><dd className="tnum">{money(totals.paid)}</dd></div>
          </dl>
        </div>
        <dl className="aff-stats">
          {[
            ["Referred sales", money(totals.sales)],
            ["Orders", totals.orders],
            ["Visits", SAMPLE.visits],
            ["Visits that ordered", `${((totals.orders / SAMPLE.visits) * 100).toFixed(1)}%`],
          ].map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd className="tnum">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <ShareCard />
      <section className="account-card p-5 sm:p-7"><EarningsChart /></section>
      <Panel title="Latest commissions">
        <Table caption="Latest commissions" columns={COMMISSION_COLUMNS} rows={commissions.slice(0, 5)} rowKey={(row) => row.id} />
        <a href={`${AFFILIATE.area}/commissions`} className="text-link mt-5 inline-flex items-center gap-1.5">
          All commissions <ArrowRight size={15} aria-hidden="true" />
        </a>
      </Panel>
    </>
  );
}

function Links() {
  const [id, setId] = useState(products[0].id);
  const product = products.find((item) => item.id === id);
  const link = refLink(product.url);
  return (
    <>
      <ShareCard />
      <Panel title="Link to a product" subtitle="Pick a product and share a link that opens it with your referral attached.">
        <div className="grid items-end gap-5 md:grid-cols-[112px_minmax(0,1fr)]">
          <img src={product.image} alt="" className="size-28 rounded-2xl object-cover" />
          <div className="min-w-0 space-y-4">
            <label className="account-field">
              <span>Product</span>
              <select value={id} onChange={(event) => setId(event.target.value)}>
                {products.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-2.5">
              <input
                readOnly
                value={link}
                aria-label={`Referral link for ${product.name}`}
                onFocus={(event) => event.target.select()}
                className="aff-link"
              />
              <CopyButton text={link} label="Copy link" />
            </div>
          </div>
        </div>
      </Panel>
      <Panel title="Before you share">
        <p className="leading-relaxed text-muted">
          Keep all messaging compliant with our research-use-only positioning (no human
          consumption or therapeutic claims).{" "}
          <a href={AFFILIATE.terms} className="text-link">Affiliate terms</a>
        </p>
      </Panel>
    </>
  );
}

function Commissions() {
  const [filter, setFilter] = useState("All");
  const rows = commissions.filter((row) => filter === "All" || row.status === filter);
  return (
    <Panel title="Commissions" subtitle="15% of each qualifying order placed through your link or code.">
      <div className="filter-row mb-5" role="group" aria-label="Filter by status">
        {["All", "Pending", "Approved", "Paid"].map((name) => (
          <button key={name} type="button" className="filter-chip" aria-pressed={name === filter} onClick={() => setFilter(name)}>
            {name}
          </button>
        ))}
      </div>
      {rows.length ? (
        <Table caption={`${filter} commissions`} columns={COMMISSION_COLUMNS} rows={rows} rowKey={(row) => row.id} />
      ) : (
        <p className="py-8 text-center text-muted">No {filter.toLowerCase()} commissions right now.</p>
      )}
    </Panel>
  );
}

function Visits() {
  return (
    <Panel title="Visits" subtitle="The latest people who arrived through your link.">
      <Table
        caption="Latest visits"
        columns={[
          ["Date", (row) => day(row.date)],
          ["Landed on", (row) => <span className="break-all">{row.page}</span>],
          ["Came from", (row) => row.source],
          ["Ordered", (row) => (row.ordered ? <strong>Yes</strong> : "No")],
        ]}
        rows={visits}
      />
    </Panel>
  );
}

function Payouts() {
  return (
    <>
      <section className="account-card p-5 sm:p-7" aria-label="Next payout">
        <p className="text-muted">Next payout, {day(nextPayout)}</p>
        <p className="aff-balance tnum">{money(totals.approved)}</p>
        <p className="text-[14.5px] text-muted">
          Commissions are paid monthly. <a href={`${AFFILIATE.area}/profile`} className="text-link">Update payout details</a>
        </p>
      </section>
      <Panel title="Payout history">
        {payouts.length ? (
          <Table
            caption="Past payouts"
            columns={[
              ["Paid on", (row) => day(row.date)],
              ["For", (row) => `${monthName(row.month, "long")} ${row.month.getFullYear()}`],
              ["Status", () => <Status value="Paid" />],
              ["Amount", (row) => <strong>{money(row.amount)}</strong>, true],
            ]}
            rows={payouts}
          />
        ) : (
          <p className="text-muted">Your first payout will appear here.</p>
        )}
      </Panel>
    </>
  );
}

const CREATIVES = [
  ["Vial and atomizers banner", "/assets/format-trio-desktop.webp", "1774 × 887"],
  ["Square banner", "/assets/format-trio-mobile.webp", "941 × 900"],
  ["GLP-3 vial", "/assets/products/glp-3-10mg.webp", "1200 × 1200"],
  ["KLOW Blend vial", "/assets/products/klow-80mg.webp", "1200 × 1200"],
  ["GLP-3 10-vial kit", "/assets/kits/glp-3-10mg.webp", "1000 × 1000"],
  ["Peak Lab logo", "/assets/logo.png", "PNG"],
];

function Creatives() {
  return (
    <Panel title="Creatives" subtitle="Approved images for your site, email and social posts.">
      <ul className="aff-creatives">
        {CREATIVES.map(([name, file, size]) => (
          <li key={file}>
            <img src={file} alt="" loading="lazy" />
            <div>
              <p><strong>{name}</strong><small>{size}</small></p>
              <a href={file} download className="btn btn-line !px-4" aria-label={`Download ${name}`}>
                <Download size={16} aria-hidden="true" /> Download
              </a>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Profile() {
  const [notice, setNotice] = useState("");
  return (
    <Panel title="Profile" subtitle="Your details and where we send payouts.">
      <form
        className="grid max-w-2xl gap-5 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          setNotice("Preview: nothing was saved, because affiliate accounts aren't connected yet.");
        }}
      >
        <Field label="First name" name="first" defaultValue="Sample" autoComplete="given-name" />
        <Field label="Last name" name="last" defaultValue="Affiliate" autoComplete="family-name" />
        <div className="sm:col-span-2">
          <Field label="Email" name="email" type="email" defaultValue="affiliate@example.com" autoComplete="email" />
        </div>
        <div className="sm:col-span-2">
          <Field label="Payout email" name="payout" type="email" defaultValue="affiliate@example.com" />
        </div>
        <div className="sm:col-span-2">
          <Field label="Website or social profile" name="site" required={false} />
        </div>
        <div className="sm:col-span-2">
          <Submit>Save changes</Submit>
          <p role="status" className="mt-4 font-medium text-blue-deep">{notice}</p>
        </div>
      </form>
    </Panel>
  );
}

const VIEWS = {
  dashboard: Dashboard,
  links: Links,
  commissions: Commissions,
  visits: Visits,
  payouts: Payouts,
  creatives: Creatives,
  profile: Profile,
};

export default function AffiliateArea({ section = "dashboard" }) {
  if (!Object.hasOwn(VIEWS, section)) return <NotFound />;
  // As on the other stores, a signed-out visitor to the dashboard gets the login.
  if (!affiliateSession.active()) return <AffiliateLoginPage />;
  const View = VIEWS[section];
  const [, title] = NAV.find(([key]) => key === section);

  return (
    <div className="bg-ground">
      <div className="wrap grid items-start gap-6 py-8 lg:grid-cols-[250px_minmax(0,1fr)] lg:py-12">
        <aside className="account-card p-3 lg:sticky lg:top-24">
          <div className="flex items-center gap-3 border-b border-ink/10 p-3 pb-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink font-bold text-white" aria-hidden="true">SA</span>
            <p className="min-w-0 leading-snug">
              <strong className="block">Sample Affiliate</strong>
              <span className="tnum text-[14px] text-muted">{SAMPLE.code}</span>
            </p>
          </div>
          <nav aria-label="Affiliate sections" className="mt-3 grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1">
            {NAV.map(([key, label, Icon]) => (
              <a
                key={key}
                href={key === "dashboard" ? AFFILIATE.area : `${AFFILIATE.area}/${key}`}
                aria-current={key === section ? "page" : undefined}
                className="account-nav"
              >
                <Icon size={18} className="shrink-0" aria-hidden="true" /> {label}
              </a>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => {
              affiliateSession.end();
              navigate(AFFILIATE.login);
            }}
            className="mt-3 flex w-full items-center gap-3 border-t border-ink/10 px-3 py-4 text-[14.5px] font-semibold text-muted transition-colors hover:text-red-600"
          >
            <LogOut size={18} aria-hidden="true" /> Log out
          </button>
        </aside>

        <div className="min-w-0 space-y-5">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <h1 className="h-section">{section === "dashboard" ? "Affiliate dashboard" : title}</h1>
            <a href={`mailto:${EMAIL}`} className="text-link text-[14.5px]">Affiliate support</a>
          </header>
          <p className="preview-note">
            Sample account. Every figure here is made up until the affiliate system is connected.
          </p>
          <View />
        </div>
      </div>
    </div>
  );
}
