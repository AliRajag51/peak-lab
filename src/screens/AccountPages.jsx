import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronRight,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  Gift,
  Coins,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  MapPin,
  Package,
  UserRound,
} from "lucide-react";
import { money, products } from "../data/products";
import { certificatesFor } from "../data/certificates";
import { productOfItem } from "../data/order-products";
import { navigate, useSearch } from "../router";
import { useSite } from "../SiteContext";
import NotFound from "./NotFound";
import { trackRegister } from "../lib/tracking";
import { ReferPanel, RewardsCard, RewardsPanel } from "./ReferRewards";
import { BusyLabel, Spinner, useLeaving } from "../components/Busy";

/* Same screens and flow as the Voltera account area, in Peak Lab's look (the
   client-approved design). Every form goes through /api/account: NVM Headless
   Core on WordPress, or the local bridge emulator while no isolated test
   WordPress is configured. WordPress checks every password; the browser keeps
   none, and the session is an httpOnly cookie. */

const NAV = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["orders", "Orders", Package],
  // The Peak Lab Credit plugin's own tabs (src/screens/ReferRewards.jsx); "Refer & Earn" follows Orders, as on WordPress.
  ["refer", "Refer & Earn", Gift],
  ["rewards", "Rewards", Coins],
  ["membership", "Membership", BadgeCheck],
  ["downloads", "Downloads & COAs", Download],
  ["addresses", "Addresses", MapPin],
  ["details", "Account details", UserRound],
  ["password", "Password", LockKeyhole],
  ["payment-methods", "Payment methods", CreditCard],
];

async function api(action, body) {
  const res = await fetch(
    `/api/account/${action}`,
    body === undefined
      ? { credentials: "same-origin", cache: "no-store" }
      : {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
  ).catch(() => null);
  const data = res ? await res.json().catch(() => ({})) : {};
  window.dispatchEvent(new Event("peak:account")); // the footer shows or hides its administrators' link
  return { ok: !!res?.ok, ...data, error: res ? data.error : "Something went wrong. Please try again." };
}

/* The signed-in customer, as WordPress reports it (null when signed out). */
function useAccount() {
  const [account, setAccount] = useState({ loading: true });
  const reload = useCallback(async () => {
    const data = await api("me");
    setAccount({ loading: false, ...data });
    return data;
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return [account, reload];
}

// The approved screens use first / last; WordPress uses first_name / last_name.
const toUser = (user) =>
  user && {
    first: user.first_name || user.display_name || user.email?.split("@")[0] || "",
    last: user.last_name || "",
    email: user.email,
    phone: user.phone || "",
  };

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

/* Submits a form to /api/account/<action>; keeps the answer for its status line. */
function useSubmit(action, toBody, onDone, done = "") {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const body = toBody(values(event));
    if (body?.error) return setResult({ ok: false, error: body.error });
    setResult(null);
    setBusy(true);
    try {
      const answer = await api(action, body);
      setResult(answer);
      if (answer.ok) await onDone?.(answer, form);
    } finally {
      setBusy(false);
    }
  };
  return [submit, result ? (result.ok ? result.message || done : result.error || "That didn't work. Please try again.") : "", busy];
}

const values = (event) => Object.fromEntries(new FormData(event.currentTarget));

export function Field({ label, name, type = "text", required = true, ...props }) {
  const [shown, setShown] = useState(false);
  const secret = type === "password";
  return (
    <label className="account-field">
      <span>{label}</span>
      <span className="relative block">
        <input name={name} type={secret && shown ? "text" : type} required={required} {...props} />
        {secret && (
          <button
            type="button"
            aria-label="Show password"
            aria-pressed={shown}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-muted hover:text-ink"
            onClick={() => setShown(!shown)}
          >
            {shown ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        )}
      </span>
    </label>
  );
}

export function Submit({ children, busy = false, busyText = "Saving" }) {
  return (
    <button type="submit" className="btn btn-ink h-12 !px-7" disabled={busy} aria-busy={busy || undefined}>
      <BusyLabel busy={busy} text={busyText}>
        <span>{children}</span>
        <ArrowUpRight size={17} aria-hidden="true" />
      </BusyLabel>
    </button>
  );
}

export function Panel({ title, subtitle, children }) {
  return (
    <section className="account-card p-5 sm:p-7">
      <div className="mb-6">
        <h2 className="account-title">{title}</h2>
        {subtitle && <p className="mt-2 leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function Empty({ icon: Icon, title, text, href, action }) {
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

/* ---- signed out ---- */

// WordPress's own Google login, which signs this site in on the way back (api/auth/google).
export function GoogleButton({ label = "Continue with Google" }) {
  const [leaving, setLeaving] = useLeaving();
  const go = () => {
    setLeaving(true);
    // Sent here to sign in for checkout: go on to it afterwards.
    const checkout = new URLSearchParams(location.search).get("error") === "signin_to_checkout";
    location.assign(`/api/auth/google?to=${encodeURIComponent(checkout ? "/checkout" : location.pathname)}`);
  };
  return (
    <div>
      <button type="button" className="google-btn" onClick={go} disabled={leaving} aria-busy={leaving || undefined}>
        {leaving ? <Spinner /> : <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>}
        {label}
      </button>
    </div>
  );
}

function OrDivider() {
  return (
    <p className="or-divider">
      <span>or with email</span>
    </p>
  );
}

function SignIn({ onSignIn }) {
  const [login, loginNotice, loggingIn] = useSubmit("login", (v) => ({ email: v.email, password: v.password }), onSignIn);
  const [register, registerNotice, registering] = useSubmit(
    "register",
    (v) => (trackRegister(v.email), {
      first_name: v.first,
      last_name: v.last,
      email: v.email,
      password: v.password,
      marketing_consent: v.updates === "on",
    }),
    onSignIn
  );
  // Back from a Google sign-in that did not finish.
  const googleFailed = /^(auth_return|google)/.test(useSearch().get("error") || "");
  return (
    <div className="grid gap-6 py-10 lg:grid-cols-2 lg:gap-8 lg:py-14">
      {googleFailed && (
        <p role="status" className="preview-note lg:col-span-2">
          We couldn't sign you in with Google. Try again, or use your email.
        </p>
      )}
      <section className="account-card p-5 sm:p-9">
        <h2 className="account-title sm:!text-[32px]">Welcome back.</h2>
        <p className="mt-2 text-muted">Sign in with the email you order with.</p>
        <div className="mt-7">
          <GoogleButton />
        </div>
        <OrDivider />
        <form
          className="space-y-5"
          onSubmit={login}
        >
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field label="Password" name="password" type="password" autoComplete="current-password" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Submit busy={loggingIn} busyText="Signing in">Sign in</Submit>
            <a href="/account/lost-password" className="font-semibold hover:text-blue-deep">
              Forgot password?
            </a>
          </div>
          <p role="status" className="font-medium text-blue-deep">{loginNotice}</p>
        </form>
      </section>

      <section className="account-card bg-[linear-gradient(135deg,#fff,rgb(var(--soft)),#fff)] p-5 sm:p-9">
        <h2 className="account-title sm:!text-[32px]">Open an Account.</h2>
        <p className="mt-2 leading-relaxed text-muted">
          Order history and batch certificates, filed under one address.
        </p>
        <div className="mt-7">
          <GoogleButton label="Sign up with Google" />
        </div>
        <OrDivider />
        <form
          className="space-y-5"
          onSubmit={register}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" name="first" autoComplete="given-name" />
            <Field label="Last name" name="last" autoComplete="family-name" />
          </div>
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field label="Password" name="password" type="password" minLength={8} autoComplete="new-password" />
          <p className="text-[14.5px] text-muted">At least 8 characters.</p>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-blue-deep/25 bg-white px-4 py-3.5">
            <input type="checkbox" name="updates" className="mt-0.5 size-5 shrink-0 accent-blue-deep" />
            <span>
              <strong className="block text-[15px]">Keep me subscribed to email updates.</strong>
              <span className="mt-0.5 block text-[14px] leading-relaxed text-muted">
                Receive product news, offers and marketing emails. You can unsubscribe at
                any time.
              </span>
            </span>
          </label>
          <Submit busy={registering} busyText="Creating your account">Open an Account</Submit>
          <p role="status" className="font-medium text-blue-deep">{registerNotice}</p>
        </form>
      </section>
    </div>
  );
}

function ForgotPassword() {
  const [submit, sent, busy] = useSubmit("forgot", (v) => ({ email: v.email }));
  return (
    <div className="mx-auto max-w-xl py-12">
      <Panel
        title="Forgot password?"
        subtitle="Enter the email you order with and we'll send you a link to set a new password."
      >
        <form
          className="space-y-5"
          onSubmit={submit}
        >
          <Field label="Email address" name="email" type="email" autoComplete="email" />
          <Submit busy={busy} busyText="Sending">Send reset link</Submit>
        </form>
        <a href="/account" className="mt-5 inline-block font-semibold hover:text-blue-deep">
          Back to sign in
        </a>
        <div aria-live="polite">
          {sent && <p className="preview-note mt-5">{sent}</p>}
        </div>
      </Panel>
    </div>
  );
}

function PasswordForm({ reset = false }) {
  const params = useSearch();
  const [submit, notice, busy] = useSubmit(
    reset ? "reset" : "password",
    (v) => {
      if (v.password !== v.confirm) return { error: "Passwords do not match." };
      return reset
        ? { key: params.get("key"), id: params.get("id") || "", login: params.get("login") || "", password: v.password, confirm: v.confirm }
        : { current_password: v.current, password: v.password, confirm: v.confirm };
    },
    (answer, form) => form.reset()
  );
  return (
    <Panel title={reset ? "Reset password" : "Change password"} subtitle="Use at least eight characters.">
      <form
        className="max-w-xl space-y-5"
        onSubmit={submit}
      >
        {!reset && <Field label="Current password" name="current" type="password" autoComplete="current-password" />}
        <Field label="New password" name="password" type="password" minLength={8} autoComplete="new-password" />
        <Field label="Confirm password" name="confirm" type="password" minLength={8} autoComplete="new-password" />
        <Submit busy={busy}>Update password</Submit>
        <p role="status" className="font-medium text-blue-deep">{notice}</p>
      </form>
      {reset && (
        <a href="/account" className="mt-3 inline-block font-semibold hover:text-blue-deep">
          Back to sign in
        </a>
      )}
    </Panel>
  );
}

function ExpiredLink() {
  return (
    <Panel
      title="This link has expired"
      subtitle="Reset links can only be used once, and they expire. Ask for a fresh one and it will arrive at the same address."
    >
      <a href="/account/lost-password" className="btn btn-ink h-12">
        Request a new link
        <ArrowUpRight size={17} aria-hidden="true" />
      </a>
    </Panel>
  );
}

/* ---- signed in ---- */

function Orders({ orders }) {
  return (
    <Panel title="Orders" subtitle="Your recent orders from Peak Lab Peptides.">
      {orders.length ? (
        <ul className="divide-y divide-ink/10">
          {orders.map((order) => (
            <li key={order.id} className="flex items-center justify-between gap-4 py-4">
              <div>
                <p className="tnum font-semibold">{order.order_number}</p>
                <p className="mt-1 text-[14.5px] text-muted">
                  {order.status || "Order placed"} · {fmtDate(order.date)}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <strong className="tnum">{money(order.total)}</strong>
                <a href={`/track-order?order=${String(order.order_number).replace(/^#/, "")}`} className="text-link text-[14px]">
                  Track order
                </a>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty
          icon={Package}
          title="No orders yet"
          text="Orders you place will appear here."
          href="/shop"
          action="Browse compounds"
        />
      )}
    </Panel>
  );
}

function Downloads({ orders }) {
  // WordPress lists each order's items by name; match them to the catalogue.
  const bought = new Map(
    orders.flatMap((order) =>
      (order.items || []).flatMap((item) => {
        const product = productOfItem(item.name, products);
        return product ? [[product.id, product.name]] : [];
      })
    )
  );
  const files = [...bought].flatMap(([id, name]) => {
    const latest = certificatesFor(id)[0];
    return latest ? [{ ...latest, name }] : [];
  });
  return (
    <Panel
      title="Downloads & COAs"
      subtitle="Latest certificate of analysis for the products you have ordered."
    >
      {files.length ? (
        <ul className="space-y-4">
          {files.map((item) => (
            <li key={item.batch}>
              <a href={item.url} className="account-row">
                <span>{item.name} · Batch {item.batch}</span>
                <ArrowUpRight size={18} className="ml-auto shrink-0" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <Empty
          icon={FileCheck2}
          title="No documents available"
          text="Certificates for the products you order will appear here."
          href="/coa"
          action="Browse COA library"
        />
      )}
    </Panel>
  );
}

const ADDRESSES = [
  ["shipping", "Shipping address"],
  ["billing", "Billing address"],
];

// WordPress address fields ↔ the approved form's field names.
const fromWp = (a) =>
  a && a.address_1
    ? { first: a.first_name, last: a.last_name, company: a.company, line1: a.address_1, line2: a.address_2, city: a.city, state: a.state, zip: a.postcode, phone: a.phone }
    : null;

function Addresses({ addresses, user, reload }) {
  const saved = { shipping: fromWp(addresses?.shipping), billing: fromWp(addresses?.billing) };
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const form = saved[editing] || {};

  return (
    <Panel title="Addresses" subtitle="Used to prefill checkout. You can still change them there.">
      {editing ? (
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            if (saving) return;
            const v = values(event);
            setSaving(true);
            const current = addresses?.[editing] || {};
            const answer = await api("address-save", {
              type: editing,
              fields: {
                first_name: v.first,
                last_name: v.last,
                company: v.company,
                address_1: v.line1,
                address_2: v.line2,
                city: v.city,
                state: v.state.trim().toUpperCase(),
                postcode: v.zip,
                country: current.country || "US",
                phone: v.phone,
                ...(editing === "billing" ? { email: current.email || user.email } : {}),
              },
            });
            if (!answer.ok) {
              setSaving(false);
              return setError(answer.error || "That address could not be saved.");
            }
            setError("");
            await reload();
            setSaving(false);
            setEditing(null);
          }}
        >
          <p className="font-semibold">{ADDRESSES.find(([key]) => key === editing)[1]}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name" name="first" defaultValue={form.first} autoComplete="given-name" />
            <Field label="Last name" name="last" defaultValue={form.last} autoComplete="family-name" />
          </div>
          <Field label="Company" name="company" required={false} defaultValue={form.company} autoComplete="organization" />
          <Field label="Address line 1" name="line1" defaultValue={form.line1} autoComplete="address-line1" />
          <Field label="Address line 2" name="line2" required={false} defaultValue={form.line2} autoComplete="address-line2" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City" name="city" defaultValue={form.city} autoComplete="address-level2" />
            <Field label="State" name="state" defaultValue={form.state} autoComplete="address-level1" />
            <Field label="ZIP" name="zip" defaultValue={form.zip} autoComplete="postal-code" />
          </div>
          <Field label="Phone" name="phone" type="tel" required={false} defaultValue={form.phone} autoComplete="tel" />
          <div className="flex gap-3">
            <Submit busy={saving}>Save address</Submit>
            <button type="button" className="btn btn-line h-12" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
          <p role="status" className="font-medium text-blue-deep">{error}</p>
        </form>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {ADDRESSES.map(([key, label]) => {
            const address = saved[key];
            return (
              <article key={key} className="rounded-xl border border-ink/10 bg-ground p-5">
                <strong>{label}</strong>
                {address ? (
                  <address className="mt-3 leading-7 text-muted not-italic">
                    {address.first} {address.last}
                    {address.company && <><br />{address.company}</>}
                    <br />
                    {address.line1} {address.line2}
                    <br />
                    {address.city}, {address.state} {address.zip}
                  </address>
                ) : (
                  <p className="mt-3 text-muted">Not set yet.</p>
                )}
                <button type="button" className="mt-4 font-semibold hover:text-blue-deep" onClick={() => setEditing(key)}>
                  {address ? "Edit" : "Add address"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function Details({ user, onSave }) {
  const [submit, notice, busy] = useSubmit(
    "details",
    (v) => ({ first_name: v.first, last_name: v.last, email: v.email, phone: v.phone }),
    onSave,
    "Account details saved."
  );
  return (
    <Panel title="Account details" subtitle="Keep your information up to date.">
      <form
        className="max-w-2xl space-y-5"
        onSubmit={submit}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" name="first" defaultValue={user.first} autoComplete="given-name" />
          <Field label="Last name" name="last" defaultValue={user.last} autoComplete="family-name" />
        </div>
        <Field label="Email" name="email" type="email" defaultValue={user.email} autoComplete="email" />
        <Field label="Phone" name="phone" type="tel" required={false} defaultValue={user.phone} autoComplete="tel" />
        <Submit busy={busy}>Save changes</Submit>
        <p role="status" className="font-medium text-blue-deep">{notice}</p>
      </form>
    </Panel>
  );
}

/* The customer's WooCommerce Memberships, read from WordPress through the companion plugin. */
function MembershipPanel() {
  const { add, adding } = useSite();
  const [state, setState] = useState({ loading: true });
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => setState({ loading: false, ...(await api("membership")) }), []);
  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (membership) => {
    if (!window.confirm(`Cancel your ${membership.plan}? The 20% member discount stops straight away.`)) return;
    setNotice("");
    const result = await api("membership-cancel", { id: membership.id });
    if (!result.ok) return setNotice(result.error || "Your membership could not be cancelled. Please contact us.");
    setState({ loading: false, ...result });
    setNotice(`Your ${membership.plan} is cancelled.`);
  };

  if (state.loading) return <Panel title="Membership"><p className="text-muted">Loading your membership…</p></Panel>;
  if (state.available === false) {
    return (
      <Panel title="Membership" subtitle="Your membership details are not available here yet.">
        <Empty icon={BadgeCheck} title="Membership details coming soon" text="Members still get 20% off at checkout." href="/membership" action="About membership" />
      </Panel>
    );
  }
  const list = state.memberships || [];
  if (!list.length) {
    return (
      <Panel title="Membership" subtitle="Members save 20% on every order.">
        <Empty icon={BadgeCheck} title="You are not a member yet" text="Join to get 20% off every order, from the order you join with." href="/membership" action="See membership plans" />
      </Panel>
    );
  }
  return (
    <Panel title="Membership" subtitle={state.member ? "Your 20% member discount applies to every order." : "You have no active membership."}>
      <ul className="space-y-3">
        {list.map((m) => (
          <li key={m.id} className="rounded-xl border border-ink/10 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-[19px] font-bold tracking-[-0.02em]">{m.plan}</p>
              <span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${m.active ? "bg-blue/10 text-blue-deep" : "bg-ink/5 text-muted"}`}>{m.label}</span>
            </div>
            <dl className="mt-3 grid gap-1 text-[14.5px] sm:grid-cols-2">
              {m.start && <div><dt className="inline text-muted">Started </dt><dd className="inline font-semibold">{fmtDate(m.start)}</dd></div>}
              {m.status === "cancelled" ? (
                <div>
                  <dt className="inline text-muted">Cancelled </dt>
                  <dd className="inline font-semibold">{fmtDate(m.cancelled) || "–"}</dd>
                </div>
              ) : (
                <div>
                  <dt className="inline text-muted">{m.active ? "Ends " : "Ended "}</dt>
                  <dd className="inline font-semibold">{m.end ? fmtDate(m.end) : m.active ? "Never" : "–"}</dd>
                </div>
              )}
            </dl>
            {(m.canRenew || m.canCancel) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {/* Not while it runs: on this store a new purchase restarts the term instead of adding to it. */}
                {m.canRenew && !m.active && m.renewProduct && (
                  <button type="button" className="btn btn-ink h-11" onClick={() => add(m.renewProduct)} disabled={adding.includes(m.renewProduct)} aria-busy={adding.includes(m.renewProduct) || undefined}>
                    <BusyLabel busy={adding.includes(m.renewProduct)} text="Adding">Renew membership</BusyLabel>
                  </button>
                )}
                {m.canCancel && m.active && (
                  <button type="button" className="btn btn-line h-11" onClick={() => cancel(m)}>
                    Cancel membership
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {notice && <p role="status" className="mt-4 font-medium text-blue-deep">{notice}</p>}
    </Panel>
  );
}

function Dashboard({ user, orders }) {
  return (
    <>
      <div className="relative isolate overflow-hidden rounded-2xl bg-[linear-gradient(100deg,rgb(var(--ink)),#0b3f8a_60%,rgb(var(--blue-deep)))] p-6 text-white sm:p-8">
        <LayoutDashboard
          aria-hidden="true"
          size={160}
          strokeWidth={0.7}
          className="pointer-events-none absolute -bottom-10 -right-5 -z-10 text-white/10"
        />
        <h2 className="font-display text-[26px] font-bold tracking-[-0.03em] sm:text-[34px]">
          Welcome, {user.first}.
        </h2>
        <p className="mt-2 text-white/85">Your research account and documentation in one place.</p>
      </div>
      <RewardsCard />
      <Orders orders={orders.slice(0, 3)} />
      <Panel title="Quick Access">
        <div className="grid gap-3 sm:grid-cols-2">
          {NAV.slice(1, 5).map(([slug, label, Icon]) => (
            <a key={slug} href={`/account/${slug}`} className="account-row">
              <Icon size={21} className="shrink-0 text-blue-deep" aria-hidden="true" />
              {label}
              <ArrowUpRight size={16} className="ml-auto" aria-hidden="true" />
            </a>
          ))}
        </div>
      </Panel>
    </>
  );
}

function SignedIn({ user, account, section, onSave, onSignOut }) {
  const orders = account.orders || [];
  const [leaving, setLeaving] = useState(false);
  const signOut = async () => {
    setLeaving(true);
    try {
      await onSignOut();
    } finally {
      setLeaving(false);
    }
  };
  return (
    <div className="grid items-start gap-7 py-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:py-14">
      <aside className="account-card p-3 lg:sticky lg:top-28">
        <div className="border-b border-ink/10 p-3 pb-5">
          <p className="font-bold">{user.first} {user.last}</p>
          <p className="mt-1 truncate text-[14.5px] text-muted">{user.email}</p>
        </div>
        <nav aria-label="Account sections" className="mt-3 grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
          {NAV.map(([slug, label, Icon]) => (
            <a
              key={slug}
              href={slug === "dashboard" ? "/account" : `/account/${slug}`}
              aria-current={slug === section ? "page" : undefined}
              className="account-nav"
            >
              <Icon size={18} className="shrink-0" aria-hidden="true" />
              {label}
            </a>
          ))}
        </nav>
        <button
          type="button"
          onClick={signOut}
          disabled={leaving}
          aria-busy={leaving || undefined}
          className="mt-3 flex w-full items-center gap-3 border-t border-ink/10 px-3 py-4 text-[14.5px] font-semibold text-muted transition-colors hover:text-red-600"
        >
          <BusyLabel busy={leaving} text="Signing out">
            <LogOut size={18} aria-hidden="true" /> Sign out
          </BusyLabel>
        </button>
      </aside>
      <div className="min-w-0 space-y-5">
        {section === "dashboard" && <Dashboard user={user} orders={orders} />}
        {section === "orders" && <Orders orders={orders} />}
        {section === "refer" && <ReferPanel />}
        {section === "rewards" && <RewardsPanel />}
        {section === "membership" && <MembershipPanel />}
        {section === "downloads" && <Downloads orders={orders} />}
        {section === "addresses" && <Addresses addresses={account.addresses} user={user} reload={onSave} />}
        {section === "details" && <Details user={user} onSave={onSave} />}
        {section === "password" && <PasswordForm />}
        {section === "payment-methods" && (
          <Panel title="Payment methods" subtitle="Payment is taken securely at checkout.">
            <Empty
              icon={CreditCard}
              title="No saved payment methods"
              text="Your payment details are entered at checkout and are never stored on this site."
            />
          </Panel>
        )}
      </div>
    </div>
  );
}

export default function AccountPage({ section = "dashboard" }) {
  const [account, reload] = useAccount();
  const { refresh } = useSite();
  const search = useSearch();
  const user = toUser(account.user);
  const recovery = section === "lost-password" || section === "reset-password";
  const current = NAV.find(([slug]) => slug === section);
  if (!current && !recovery) return <NotFound />;

  // After signing in: back to the checkout hand-off when that is what asked for it.
  // Each account has its own cart, so the cart is read again after signing in and out.
  const signedInNow = async () => {
    await reload();
    refresh();
    if (new URLSearchParams(location.search).get("error") === "signin_to_checkout") location.assign("/checkout");
  };
  const signedIn = user && !recovery;

  return (
    <div className="bg-ground">
      <header className="relative isolate overflow-hidden border-b border-ink/10 bg-[linear-gradient(110deg,#fff,rgb(var(--soft))_55%,#d3e9fb)]">
        <UserRound
          strokeWidth={0.7}
          aria-hidden="true"
          className="absolute -bottom-20 -right-10 -z-10 size-72 -rotate-[15deg] text-blue-deep/15 sm:right-12 sm:size-96"
        />
        <div className="wrap py-10 lg:py-14">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[14px] text-muted">
            <a href="/" className="hover:text-blue-deep">Home</a>
            <ChevronRight size={15} aria-hidden="true" />
            <span aria-current="page" className="font-semibold text-blue-deep">My Account</span>
          </nav>
          <h1 className="h-section">
            {signedIn && section !== "dashboard" ? current[1] : "My Account"}
            <span className="text-blue">.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[16.5px] leading-relaxed text-muted">
            {signedIn
              ? "Manage your profile, orders and documents."
              : "Sign in or create your account."}
          </p>
        </div>
      </header>
      <div className="wrap">
        {section === "lost-password" ? (
          <ForgotPassword />
        ) : section === "reset-password" ? (
          <div className="mx-auto max-w-xl py-12">
            {search.get("key") ? <PasswordForm reset /> : <ExpiredLink />}
          </div>
        ) : account.loading ? null : user ? (
          <SignedIn
            key={section}
            user={user}
            account={account}
            section={section}
            onSave={reload}
            onSignOut={async () => {
              await api("logout", {});
              await reload();
              refresh();
              navigate("/account");
            }}
          />
        ) : (
          <SignIn onSignIn={signedInNow} />
        )}
      </div>
    </div>
  );
}
