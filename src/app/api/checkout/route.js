import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { bridgeApi } from "@/lib/wp/store-api";
import { sessionBackend, checkoutHandoffAvailable } from "@/lib/wp/backend";
import {
  AUTH_COOKIE,
  TOKEN_COOKIE,
  CART_REVISION_COOKIE,
  cartBinding,
  cartOwnerMatches,
  clearCartCookies,
  clearSessionCookies,
  setCartToken,
} from "@/lib/wp/session";
import {
  CHECKOUT_STATE_COOKIE,
  checkoutStateCookieOptions,
  checkoutStateHash,
  SHARED_STATE_COOKIE,
  sharedStateCookieOptions,
  newCheckoutState,
  cartReturnBinding,
} from "@/lib/wp/checkout-handoff";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";
import { safePath } from "@/lib/wp/safe-path";
import { AFFILIATE_COOKIE, decodeAffiliate } from "@/lib/referral";

/*
 * Checkout handoff (NVM Headless Core v2 protocol), ported from Voltera.
 *
 * Checkout and the thank-you page are NOT pages of this storefront. They are
 * the native WooCommerce checkout and order-received pages on WordPress, so
 * the installed payment gateways (NMI, custom gateways/Zelle), Peak Lab Rewards
 * auto-apply, Route, WooCommerce Memberships pricing and order processing run
 * exactly where they do today.
 *
 * This route trades the visitor's Cart-Token and WordPress session for a
 * single-use code at NVM Headless Core (/handoff-code), then sends the browser
 * to WooCommerce. WordPress checks that it is the same browser with a cookie
 * both addresses read (sharedStateCookieOptions), or, where it cannot, bounces
 * back once through /api/checkout-confirm, and only then opens checkout. After the
 * order, WooCommerce shows its own thank-you page; the cart comes back through
 * /api/cart/adopt.
 *
 * Against the live store it waits for go-live: NVM only accepts a handoff from
 * the storefront address set in WordPress (Frontend URL, or
 * NVM_BRIDGE_DEV_ORIGINS for localhost), which is not changed in this phase.
 * Until then the shopper is returned to the cart (checkout_at_go_live) and the
 * guard refuses /handoff-code against production.
 *
 * Guests check out without an account, as on WordPress (guest checkout on, its
 * "Checkout Gate" snippet off) and as on the StrikePoint storefront (user,
 * 22 Dec 2026). CHECKOUT_ACCOUNT = true sends a guest to sign in first again.
 */

export const CHECKOUT_ACCOUNT = false;

const DEAD_CART_CREDENTIAL = new Set(["nvm_invalid_token", "nvm_expired_token"]);

function backToCart(origin, error) {
  const url = new URL("/cart", origin);
  url.searchParams.set("error", error);
  const response = NextResponse.redirect(url, 302);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

function signIn(origin, error, from) {
  const url = new URL("/account", origin);
  url.searchParams.set("from", from);
  url.searchParams.set("error", error);
  return url;
}

export async function GET(request) {
  const limit = rateLimit(`checkout:${clientKey(request)}`, { max: 15, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const requestUrl = new URL(request.url);
  const backend = sessionBackend();
  // Against the live store the handoff needs a WordPress setting that is not
  // changed in this phase (NVM Frontend URL / NVM_BRIDGE_DEV_ORIGINS).
  if (!checkoutHandoffAvailable()) return backToCart(requestUrl.origin, "checkout_at_go_live");

  const checkoutPath = requestUrl.pathname === "/checkout" ? "/checkout" : "/api/checkout";
  const returnTo = safePath(requestUrl.searchParams.get("from"), "/cart");

  const jar = await cookies();
  const auth = jar.get(AUTH_COOKIE)?.value || null;
  const token = cartOwnerMatches(jar, auth) ? jar.get(TOKEN_COOKIE)?.value || null : null;
  const revision = jar.get(CART_REVISION_COOKIE)?.value || newCheckoutState();

  if (!auth && CHECKOUT_ACCOUNT) {
    return NextResponse.redirect(signIn(requestUrl.origin, "signin_to_checkout", checkoutPath), 302);
  }

  if (!token) return NextResponse.redirect(new URL("/cart", requestUrl.origin), 302);

  const checkoutState = newCheckoutState();
  const payload = {
    frontend_origin: requestUrl.origin,
    cart_token: token,
    // A guest has no account to hand over.
    ...(auth ? { auth } : {}),
    auth_return_version: 2,
    checkout_handoff_version: 2,
    checkout_state_hash: checkoutStateHash(checkoutState),
    cart_return_version: 2,
    cart_return_binding: cartReturnBinding(cartBinding(token), revision, auth || "guest"),
  };

  let handoff;
  try {
    handoff = await bridgeApi("/handoff-code", payload);
  } catch (error) {
    if (error.status === 401) {
      const bounce = NextResponse.redirect(
        signIn(requestUrl.origin, "session_expired_at_checkout", checkoutPath),
        302,
      );
      clearSessionCookies(bounce, { clearCart: false });
      return bounce;
    }
    const ownerMismatch = error?.code === "nvm_cart_owner_mismatch";
    const deadCredential = !ownerMismatch && DEAD_CART_CREDENTIAL.has(error?.code);
    const response = backToCart(
      requestUrl.origin,
      ownerMismatch || deadCredential ? "cart_review" : "checkout_unavailable",
    );
    return ownerMismatch ? clearCartCookies(response) : response;
  }

  let target;
  try {
    target = new URL(handoff.checkout_url);
    if (target.origin !== new URL(backend.url).origin) throw new Error("untrusted target");
  } catch {
    return backToCart(requestUrl.origin, "checkout_unavailable");
  }

  if (returnTo) target.searchParams.set("return_to", returnTo);

  // Straight to checkout: the affiliate goes along here, as /api/checkout-confirm does on the long way.
  const shared = sharedStateCookieOptions(requestUrl.hostname, backend.url);
  const affiliate = shared && decodeAffiliate(jar.get(AFFILIATE_COOKIE)?.value);
  if (affiliate) for (const [key, value] of Object.entries(affiliate)) target.searchParams.set(key, value);

  const response = NextResponse.redirect(target, 302);
  setCartToken(response, token, auth);
  response.cookies.set(CART_REVISION_COOKIE, revision, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 2,
  });
  response.cookies.set(CHECKOUT_STATE_COOKIE, checkoutState, checkoutStateCookieOptions);
  if (shared) response.cookies.set(SHARED_STATE_COOKIE, checkoutState, shared);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
