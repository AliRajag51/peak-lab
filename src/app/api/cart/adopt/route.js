import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { bridgeApi, storeApi } from "@/lib/wp/store-api";
import { checkoutHandoffAvailable } from "@/lib/wp/backend";
import {
  AUTH_COOKIE,
  TOKEN_COOKIE,
  CART_REVISION_COOKIE,
  cartBinding,
  cartOwnerMatches,
  setCartToken,
} from "@/lib/wp/session";
import { cartReturnBinding, matchingCheckoutState } from "@/lib/wp/checkout-handoff";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";
import { safePath } from "@/lib/wp/safe-path";

/*
 * Return leg from WooCommerce (ported from Voltera): "Back to shop", a
 * cancelled payment, or the link on WooCommerce's own thank-you page after an
 * order. WordPress hands over a single-use code; redeeming it yields the cart
 * token WooCommerce now holds, which replaces ours only when it is provably
 * this browser's basket (the binding signed at departure). After a completed
 * order that is the empty cart, which is how the storefront cart clears.
 */

async function countItems(token) {
  try {
    const { data } = await storeApi("/cart", { token });
    const count = data?.items_count;
    return Number.isSafeInteger(count) && count >= 0 ? count : null;
  } catch {
    return null;
  }
}

export async function GET(request) {
  const limit = rateLimit(`adopt:${clientKey(request)}`, { max: 20, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const url = new URL(request.url);
  const destination = new URL(safePath(url.searchParams.get("to")), url.origin);
  const code = url.searchParams.get("code");
  if (!code || !checkoutHandoffAvailable()) return NextResponse.redirect(destination, 302);

  const jar = await cookies();
  const existingToken = jar.get(TOKEN_COOKIE)?.value || null;
  const auth = jar.get(AUTH_COOKIE)?.value || null;
  const revision = jar.get(CART_REVISION_COOKIE)?.value;

  const kept = () => {
    destination.searchParams.set("synced", "kept");
    const response = NextResponse.redirect(destination, 302);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  };

  try {
    const {
      cart_token: wpToken,
      order_completed: orderCompleted,
      cart_return_version: returnVersion,
      cart_return_binding: incomingBinding,
    } = await bridgeApi("/redeem-code", { code });

    if (!wpToken || !cartOwnerMatches(jar, auth)) return kept();

    if (returnVersion === 2 || revision) {
      const heldBinding = cartReturnBinding(cartBinding(existingToken), revision, auth);
      if (returnVersion !== 2 || !matchingCheckoutState(incomingBinding, heldBinding)) return kept();
    }

    const incoming = await countItems(wpToken);
    if (existingToken && !(incoming > 0) && !(orderCompleted && incoming === 0)) return kept();

    destination.searchParams.set("synced", "1");
    const response = NextResponse.redirect(destination, 302);
    setCartToken(response, wpToken, auth);
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch {
    return kept();
  }
}
