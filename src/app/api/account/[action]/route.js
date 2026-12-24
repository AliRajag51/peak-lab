import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { accountApi, accountReadApi, commerceMode, companionAccountApi } from "@/lib/wp/commerce";
import {
  AUTH_COOKIE,
  TOKEN_COOKIE,
  tokenCookieOptions,
  cartOwnerMatches,
  clearCartCookies,
  clearSessionCookies,
  isSessionUser,
  rebindCartOwner,
  setSessionCookies,
  setStaffCookie,
} from "@/lib/wp/session";
import { isAdministrator } from "@/lib/wp/staff";
import { getReferral, getRewards } from "@/lib/rewards/source";
import { mediaUrl } from "@/lib/catalog/map";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * Customer accounts through NVM Headless Core (port of Voltera's
 * app/api/account/[action]/route.js; no Wordfence two-factor probe — Peak Lab
 * has no Wordfence). WordPress performs every check; this route only carries
 * the answer back and holds the session in an httpOnly cookie. Credentials
 * pass through in memory for one request and are never logged or echoed.
 *
 *   GET  /api/account/me
 *   GET  /api/account/order?id=
 *   GET  /api/account/rewards         Peak Lab Rewards balance and history, through the companion plugin
 *   GET  /api/account/referral        "Refer & Earn": code, share link, stats, recent referrals (companion)
 *   GET  /api/account/membership        WooCommerce Memberships, through the companion plugin
 *   POST /api/account/membership-cancel { id }
 *   POST /api/account/{login|register|logout|forgot|reset|password|details|address-save}
 *
 * Without an isolated WordPress the local bridge emulator answers
 * (src/lib/wp/commerce.js); production is never asked.
 */

const noStore = { "Cache-Control": "private, no-store" };

const MESSAGES = {
  nvm_bad_credentials: "Those details did not match an account.",
  nvm_bad_request: "Please fill in every required field.",
  nvm_throttled: "Too many attempts. Wait a few minutes and try again.",
  nvm_email_taken: "An account already exists for that email. Try signing in instead.",
  nvm_bad_email: "That email address is not valid.",
  nvm_weak_password: "Use a password of at least 8 characters.",
  nvm_bad_reset_key: "That reset link has expired. Request a new one.",
  nvm_registration_closed: "Account registration is not open.",
  nvm_access_denied: "This account cannot sign in here.",
  nvm_unauthenticated: "Please sign in again.",
  nvm_invalid_address: "Please check the highlighted address fields.",
  nvm_bad_password: "That password is not correct.",
  nvm_update_failed: "That change could not be saved.",
  nvm_not_found: "That order could not be found.",
  store_not_connected: "Store not connected. Accounts are unavailable right now.",
  production_read_only: "This isn't available on the storefront yet.",
};

/* WooCommerce Memberships, as the account page shows it. */
const PLAN_STATUS = {
  active: "Active",
  complimentary: "Active",
  "free_trial": "Active",
  pending: "Pending",
  delayed: "Starts later",
  paused: "Paused",
  expired: "Ended",
  cancelled: "Cancelled",
};
function mapMembership(data) {
  const list = Array.isArray(data?.memberships) ? data.memberships : [];
  return {
    available: true,
    member: !!data?.member,
    memberships: list.map((m) => ({
      id: Number(m.id),
      plan: text(m.plan, 120),
      slug: text(m.slug, 120),
      status: text(m.status, 40),
      label: PLAN_STATUS[m.status] || "Ended",
      active: ["active", "complimentary", "free_trial"].includes(m.status),
      start: m.start || null,
      end: m.end || null,
      cancelled: m.cancelled || null,
      canCancel: !!m.can_cancel,
      canRenew: !!m.can_renew,
      renewProduct: m.renew_product ? text(m.renew_product, 120) : null,
    })),
  };
}

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: noStore });
}

function failure(error, fallback = "Something went wrong. Please try again.") {
  const code = typeof error?.code === "string" ? error.code : "";
  const status = error?.status >= 400 && error?.status < 500 ? error.status : 502;
  const known = MESSAGES[code];
  const message =
    known || (status < 500 && error?.message && error.message.length < 200 ? error.message : fallback);
  const body = { error: message, code: code || undefined };
  if (Array.isArray(error?.fields)) body.fields = error.fields;
  return json(body, status);
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

const text = (value, max = 200) => String(value ?? "").trim().slice(0, max);

async function requireAuth() {
  const jar = await cookies();
  return jar.get(AUTH_COOKIE)?.value || null;
}

/* ------------------------------------------------------------------- reads */

function mapOrder(order) {
  return {
    id: order.id,
    order_number: `#${order.number ?? order.id}`,
    date: order.date,
    status: order.status_label || order.status,
    status_slug: order.status,
    total: Number(order.total) || 0,
    currency: order.currency || "USD",
    item_count: order.item_count,
    items: (order.items || []).map((item) => ({ name: item.name, quantity: item.quantity })),
  };
}

function mapOrderDetail(order) {
  return {
    ...mapOrder(order),
    subtotal: Number(order.subtotal) || 0,
    shipping_total: Number(order.shipping_total) || 0,
    discount_total: Number(order.discount_total) || 0,
    tax_total: Number(order.tax_total) || 0,
    payment_method_title: order.payment_method_title || "",
    date_paid: order.date_paid || null,
    date_completed: order.date_completed || null,
    customer_note: order.customer_note || "",
    needs_payment: order.needs_payment === true,
    billing: order.billing || null,
    shipping: order.shipping || null,
    // WooCommerce's own rows (shipping method, payment method, fees, totals).
    totals: Array.isArray(order.totals) ? order.totals : [],
    items: (order.items || []).map((item) => ({
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      sku: item.sku || "",
      total: Number(item.total) || 0,
      subtotal: Number(item.subtotal) || 0,
      image: mediaUrl(item.image || null, 384),
      slug: item.permalink_slug || null,
    })),
  };
}

async function readMe() {
  const mode = commerceMode();
  const auth = await requireAuth();
  if (!auth) return json({ user: null, orders: [], addresses: null, mode });

  let me;
  try {
    me = await accountReadApi("/me", { auth });
  } catch (error) {
    const rejected = error?.status === 401 || error?.status === 403;
    const res = json(
      { user: null, orders: [], addresses: null, mode, ...(rejected ? {} : { unavailable: true }) },
      rejected ? 200 : 503,
    );
    if (rejected) clearSessionCookies(res, { clearCart: false });
    return res;
  }
  if (!isSessionUser(me?.user)) return json({ user: null, orders: [], addresses: null, mode });

  const [orders, addresses, administrator] = await Promise.all([
    accountReadApi("/me/orders", { auth, limit: 20, page: 1 }).catch(() => null),
    accountReadApi("/me/addresses", { auth }).catch(() => null),
    isAdministrator(auth),
  ]);

  const res = json({
    mode,
    user: { ...me.user, phone: addresses?.billing?.phone || "" },
    orders: Array.isArray(orders?.orders) ? orders.orders.map(mapOrder) : [],
    orders_total: orders?.total ?? 0,
    orders_unavailable: orders === null,
    addresses: addresses
      ? {
          billing: addresses.billing,
          shipping: addresses.shipping,
          countries: addresses.countries,
          billing_states: addresses.billing_states,
          shipping_states: addresses.shipping_states,
        }
      : null,
  });
  setStaffCookie(res, administrator);
  return res;
}

export async function GET(request, { params }) {
  const { action } = await params;
  if (action === "me") return readMe();

  const auth = await requireAuth();
  if (!auth) return json({ error: MESSAGES.nvm_unauthenticated, code: "nvm_unauthenticated" }, 401);

  if (action === "order") {
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!Number.isSafeInteger(id) || id <= 0) return json({ error: MESSAGES.nvm_not_found }, 404);
    try {
      const { order } = await accountReadApi("/me/order", { auth, id });
      return json({ order: mapOrderDetail(order) });
    } catch (error) {
      return failure(error, "Order details are temporarily unavailable.");
    }
  }

  if (action === "membership") {
    try {
      return json(mapMembership(await companionAccountApi("/me/membership", { auth })));
    } catch (error) {
      // Until the companion plugin is on WordPress the page says so instead of guessing.
      return json({ available: false, member: false, memberships: [] }, error?.status === 401 ? 401 : 200);
    }
  }

  if (action === "rewards") {
    try {
      return json({ rewards: await getRewards(auth) });
    } catch (error) {
      return json({ rewards: null, unavailable: true }, error?.status === 401 ? 401 : 503);
    }
  }

  if (action === "referral") {
    try {
      return json({ referral: await getReferral(auth, new URL(request.url).origin) });
    } catch (error) {
      return json({ referral: null, unavailable: true }, error?.status === 401 ? 401 : 503);
    }
  }

  return json({ error: "Not found." }, 404);
}

/* ------------------------------------------------------------------ writes */

async function signInOrRegister(mode, body) {
  const jar = await cookies();
  const previousAuth = jar.get(AUTH_COOKIE)?.value || null;
  const heldCart = cartOwnerMatches(jar, previousAuth) ? jar.get(TOKEN_COOKIE)?.value || null : null;

  const payload = { email: text(body.email, 254), password: String(body.password ?? "") };
  if (!payload.email || !payload.password) return json({ error: MESSAGES.nvm_bad_request }, 400);
  if (mode === "register") {
    payload.first_name = text(body.first_name, 80);
    payload.last_name = text(body.last_name, 80);
    if (payload.password.length < 8) return json({ error: MESSAGES.nvm_weak_password }, 400);
    if (body.marketing_consent === true) payload.marketing_consent = "1";
  }
  // Carry the guest basket to the account.
  if (heldCart) payload.cart_token = heldCart;

  let result;
  try {
    result =
      mode === "register"
        ? await accountApi("/register", payload, { form: true })
        : await accountApi("/signin", payload);
  } catch (error) {
    return failure(error, "Sign-in is temporarily unavailable. Please try again.");
  }

  if (!result?.auth || !isSessionUser(result.user)) {
    return json({ error: "Sign-in is temporarily unavailable. Please try again." }, 502);
  }

  const res = json({ ok: true, user: result.user });
  if (!setSessionCookies(res, result)) {
    return json({ error: "Sign-in is temporarily unavailable. Please try again." }, 502);
  }

  const accountChanged = previousAuth && previousAuth.split("|")[0] !== result.auth.split("|")[0];
  const cartToken = accountChanged ? null : result.cart_token || heldCart;
  if (cartToken) res.cookies.set(TOKEN_COOKIE, cartToken, tokenCookieOptions);
  else clearCartCookies(res);
  rebindCartOwner(res, result.auth);
  return res;
}

export async function POST(request, { params }) {
  const { action } = await params;

  const strict = ["login", "register", "forgot", "reset"].includes(action);
  const limit = rateLimit(`account-${action}:${clientKey(request)}`, { max: strict ? 10 : 30, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!sameOrigin(request)) return forbidden();

  const body = await readJson(request);

  try {
    if (action === "login") return await signInOrRegister("signin", body);
    if (action === "register") return await signInOrRegister("register", body);
  } catch (error) {
    if (error?.code === "production_read_only") {
      return json({ error: "Accounts are not connected in this environment." }, 503);
    }
    throw error;
  }

  if (action === "forgot") {
    const email = text(body.email, 254);
    if (!email) return json({ error: MESSAGES.nvm_bad_email }, 400);
    try {
      await accountApi("/lost-password", { email });
    } catch (error) {
      // Only problems with what was typed are reported; anything else is
      // answered like a success so the form never reveals who has an account.
      if (["nvm_bad_email", "nvm_throttled"].includes(error?.code)) return failure(error);
    }
    return json({
      ok: true,
      message: "If that address has an account, a reset link is on its way.",
    });
  }

  if (action === "reset") {
    const key = text(body.key, 200);
    const login = text(body.login, 200);
    const id = text(body.id, 20);
    const password = String(body.password ?? "");
    if (!key || (!login && !id)) return json({ error: MESSAGES.nvm_bad_reset_key }, 400);
    if (password.length < 8) return json({ error: MESSAGES.nvm_weak_password }, 400);
    if (body.confirm !== undefined && body.confirm !== password) {
      return json({ error: "Passwords do not match." }, 400);
    }
    try {
      const result = await accountApi("/reset-password", { key, login, id, new_password: password });
      if (result?.ok !== true) return json({ error: MESSAGES.nvm_bad_reset_key }, 400);
    } catch (error) {
      return failure(error);
    }
    const res = json({ ok: true, message: "Password updated. You can sign in now." });
    clearSessionCookies(res, { clearCart: false });
    return res;
  }

  if (action === "logout") {
    const auth = await requireAuth();
    if (auth) {
      try {
        await accountApi("/logout", { auth });
      } catch {
        /* The local session is cleared either way. */
      }
    }
    const res = json({ ok: true });
    clearSessionCookies(res);
    return res;
  }

  /* Everything below needs a signed-in customer. */
  const auth = await requireAuth();
  if (!auth) return json({ error: MESSAGES.nvm_unauthenticated, code: "nvm_unauthenticated" }, 401);

  try {
    if (action === "membership-cancel") {
      const id = Number(body.id);
      if (!Number.isSafeInteger(id) || id <= 0) return json({ error: "That membership could not be found." }, 404);
      return json({ ok: true, ...mapMembership(await companionAccountApi("/me/membership/cancel", { auth, id })) });
    }

    if (action === "password") {
      const next = String(body.password ?? "");
      if (next.length < 8) return json({ error: MESSAGES.nvm_weak_password }, 400);
      if (body.confirm !== undefined && body.confirm !== next) {
        return json({ error: "Passwords do not match." }, 400);
      }
      const result = await accountApi("/me/password", {
        auth,
        current_password: String(body.current_password ?? ""),
        new_password: next,
      });
      const res = json({ ok: true, message: "Password updated." });
      // WordPress rotates the session when a password changes.
      if (result?.auth) setSessionCookies(res, result);
      return res;
    }

    if (action === "details") {
      const result = await accountApi("/me/update", {
        auth,
        first_name: text(body.first_name, 80),
        last_name: text(body.last_name, 80),
        email: text(body.email, 254),
        // WordPress asks for it only when the email address changes.
        current_password: String(body.current_password ?? ""),
      });
      if (body.phone !== undefined) {
        // Phone lives on the billing address in WooCommerce.
        const current = await accountReadApi("/me/addresses", { auth }).catch(() => null);
        if (current?.billing) {
          await accountApi("/me/address", {
            auth,
            type: "billing",
            fields: { ...current.billing, phone: text(body.phone, 40) },
          }).catch(() => null);
        }
      }
      const res = json({ ok: true, user: result?.user ?? null });
      if (result?.auth) setSessionCookies(res, result);
      return res;
    }

    if (action === "address-save") {
      const type = body.type === "shipping" ? "shipping" : body.type === "billing" ? "billing" : null;
      if (!type) return json({ error: "Unknown address type." }, 400);
      const fields = {};
      for (const key of [
        "first_name", "last_name", "company", "address_1", "address_2",
        "city", "state", "postcode", "country", "phone", "email",
      ]) {
        if (body.fields?.[key] !== undefined) fields[key] = text(body.fields[key], 200);
      }
      await accountApi("/me/address", { auth, type, fields });
      return json({ ok: true });
    }
  } catch (error) {
    // A wrong password is a 401 too, but it is not a lost session.
    if (error?.status === 401 && error?.code !== "nvm_bad_password") {
      const res = json({ error: MESSAGES.nvm_unauthenticated, code: "nvm_unauthenticated" }, 401);
      clearSessionCookies(res, { clearCart: false });
      return res;
    }
    return failure(error);
  }

  return json({ error: "Not found." }, 404);
}
