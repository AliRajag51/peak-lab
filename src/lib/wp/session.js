import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { accountReadApi } from "./commerce";

/*
 * Cart and customer session cookies, as on the Nextgen storefront.
 *
 *  wc_cart_token  WooCommerce Store API Cart-Token. httpOnly: client JS never
 *                 sees it, it is never in localStorage.
 *  wc_cart_owner  HMAC binding the token to the signed-in account (or guest),
 *                 so a cart never follows a different person.
 *  wp_auth        The WordPress session minted by the bridge. WordPress stays
 *                 the authority and re-validates it on every account read.
 *  wp_name        Readable first name for the header. Display only.
 *  pl_staff       Readable "1" for an administrator: shows the footer link. Display only; the page checks again.
 */

export const TOKEN_COOKIE = "wc_cart_token";
export const CART_OWNER_COOKIE = "wc_cart_owner";
export const CART_REVISION_COOKIE = "wc_cart_revision";
export const AUTH_COOKIE = "wp_auth";
export const NAME_COOKIE = "wp_name";
export const STAFF_COOKIE = "pl_staff";

const secure = process.env.NODE_ENV === "production";

export const tokenCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  secure,
  maxAge: 60 * 60 * 24 * 2, // WooCommerce's 48h session lifetime
};

export const authCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  secure,
  maxAge: 60 * 60 * 24 * 14,
};

const nameCookieOptions = { ...authCookieOptions, httpOnly: false };
const cleared = (options) => ({ ...options, maxAge: 0 });

function digest(purpose, value) {
  // The bridge key signs the cart-owner binding (Voltera pattern).
  const secret = process.env.NVM_BRIDGE_KEY || null;
  if (!secret) throw new Error("Cart signing key is unavailable.");
  return createHmac("sha256", secret)
    .update(`${purpose}\0${value}`)
    .digest("base64url");
}

/** Stable identity of a cart token (its WooCommerce session), for binding. */
export function cartBinding(token) {
  if (!token) return "empty";
  let subject = String(token);
  try {
    const payload = JSON.parse(
      Buffer.from(subject.split(".")[1], "base64url").toString("utf8"),
    );
    if (
      typeof payload?.user_id === "string" ||
      Number.isSafeInteger(payload?.user_id)
    ) {
      subject = `session:${payload.user_id}`;
    }
  } catch {
    /* Opaque tokens stay supported. */
  }
  return digest("cart", subject);
}

export function cartOwnerMatches(jar, auth) {
  const owner = jar.get(CART_OWNER_COOKIE)?.value;
  if (!owner) return true;
  const expected = Buffer.from(digest("owner", auth || "guest"));
  const actual = Buffer.from(owner);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function setCartToken(response, token, auth) {
  if (token) {
    response.cookies.set(TOKEN_COOKIE, token, tokenCookieOptions);
    response.cookies.set(
      CART_OWNER_COOKIE,
      digest("owner", auth || "guest"),
      tokenCookieOptions,
    );
  } else {
    clearCartCookies(response);
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export function rebindCartOwner(response, auth) {
  response.cookies.set(
    CART_OWNER_COOKIE,
    digest("owner", auth || "guest"),
    tokenCookieOptions,
  );
}

export function clearCartCookies(response) {
  for (const name of [TOKEN_COOKIE, CART_OWNER_COOKIE, CART_REVISION_COOKIE]) {
    response.cookies.set(name, "", cleared(tokenCookieOptions));
  }
  return response;
}

/** The held cart token, only if it belongs to whoever is signed in now. */
export async function readCartToken() {
  const jar = await cookies();
  const auth = jar.get(AUTH_COOKIE)?.value || null;
  if (!cartOwnerMatches(jar, auth)) return null;
  return jar.get(TOKEN_COOKIE)?.value || null;
}

export async function readAuth() {
  const jar = await cookies();
  return jar.get(AUTH_COOKIE)?.value || null;
}

/* ---------------------------------------------------------------- session */

/** WordPress auth cookie values are "login|expiration|token|hmac". */
function sessionExpiry(result, now = Date.now()) {
  const parts = String(result?.auth || "").split("|");
  if (parts.length !== 4 || parts.some((part) => !part)) return null;
  const embedded = Number(parts[1]);
  const expires = Math.min(Number(result?.expires ?? embedded), embedded);
  if (!Number.isFinite(expires) || expires * 1000 <= now) return null;
  return Math.min(expires * 1000, now + authCookieOptions.maxAge * 1000);
}

export function isSessionUser(user) {
  return (
    !!user &&
    typeof user === "object" &&
    !Array.isArray(user) &&
    Number.isSafeInteger(user.id) &&
    user.id > 0
  );
}

/** Store a bridge-minted session. Returns false if it is not usable. */
export function setSessionCookies(response, result) {
  const expiresAt = sessionExpiry(result);
  if (typeof result?.auth !== "string" || !result.auth || !expiresAt) return false;
  const maxAge = Math.floor((expiresAt - Date.now()) / 1000);
  response.cookies.set(AUTH_COOKIE, result.auth, { ...authCookieOptions, maxAge });
  const first = String(result.user?.first_name || "").trim();
  if (first) {
    response.cookies.set(NAME_COOKIE, first.slice(0, 40), {
      ...nameCookieOptions,
      maxAge,
    });
  } else {
    response.cookies.set(NAME_COOKIE, "", cleared(nameCookieOptions));
  }
  return true;
}

/** Shows or hides what only administrators see. Unknown (null) changes nothing. */
export function setStaffCookie(response, administrator) {
  if (administrator === null) return;
  response.cookies.set(STAFF_COOKIE, administrator ? "1" : "", administrator ? nameCookieOptions : cleared(nameCookieOptions));
}

export function clearSessionCookies(response, { clearCart = true } = {}) {
  response.cookies.set(AUTH_COOKIE, "", cleared(authCookieOptions));
  response.cookies.set(NAME_COOKIE, "", cleared(nameCookieOptions));
  response.cookies.set(STAFF_COOKIE, "", cleared(nameCookieOptions));
  // The former account's cart token must not stay with the next visitor.
  if (clearCart) clearCartCookies(response);
}

/**
 * Who is signed in, confirmed with WordPress.
 * guest: no session, or WordPress rejected it. unavailable: we could not ask.
 */
export async function resolveSession() {
  const auth = await readAuth();
  if (!auth) return { status: "guest", user: null, auth: null };

  try {
    const data = await accountReadApi("/me", { auth });
    if (!isSessionUser(data?.user)) return { status: "unavailable", user: null, auth };
    return { status: "member", user: data.user, auth };
  } catch (error) {
    const rejected =
      (error?.status === 401 && error?.code === "nvm_unauthenticated") ||
      (error?.status === 403 && error?.code === "nvm_access_denied");
    return { status: rejected ? "guest" : "unavailable", user: null, auth };
  }
}
