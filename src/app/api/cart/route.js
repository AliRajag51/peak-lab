import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { accountApi, cartApi, commerceMode } from "@/lib/wp/commerce";
import { normalizeCart, EMPTY_CART } from "@/lib/wp/cart";
import { AUTH_COOKIE, TOKEN_COOKIE, cartOwnerMatches, setCartToken } from "@/lib/wp/session";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * The cart proxy (port of Voltera's app/api/cart/route.js). The browser talks
 * only to this route; the Cart-Token lives in an httpOnly cookie and is
 * exchanged server to server.
 *
 *   GET  /api/cart                                   -> { cart }
 *   POST /api/cart { action: "add", id, quantity }   (id = WC product or variation id)
 *                  { action: "update", key, quantity }
 *                  { action: "remove", key }
 *                  { action: "apply-coupon" | "remove-coupon", code }
 *                  { action: "clear" }
 *
 * Writes are sent once and never replayed. With no isolated WordPress the
 * local emulator answers (src/lib/wp/commerce.js); production is never asked.
 */

const noStore = { "Cache-Control": "private, no-store" };

async function heldToken() {
  const jar = await cookies();
  const auth = jar.get(AUTH_COOKIE)?.value || null;
  return {
    auth,
    token: cartOwnerMatches(jar, auth) ? jar.get(TOKEN_COOKIE)?.value || null : null,
  };
}

function reply(cart, token, auth, status = 200) {
  const response = NextResponse.json({ cart }, { status, headers: noStore });
  if (token) setCartToken(response, token, auth);
  return response;
}

function refusal(message, status, token, auth, cart) {
  const response = NextResponse.json({ error: message, ...(cart ? { cart } : {}) }, { status, headers: noStore });
  if (token) setCartToken(response, token, auth);
  return response;
}

/* WooCommerce's own refusal text, cleaned of HTML, for 4xx answers only. */
function customerMessage(error, fallback) {
  const raw = String(error?.upstreamMessage || "")
    .replace(/<[^>]+>/g, "")
    .replace(/&[#a-z0-9]+;/gi, " ")
    .trim();
  return raw && raw.length < 240 ? raw : fallback;
}

const empty = () => ({ ...EMPTY_CART, connected: commerceMode() === "woocommerce" });

export async function GET() {
  const { token, auth } = await heldToken();

  // No cart yet: say so without minting a WooCommerce session for every visitor.
  if (!token) return NextResponse.json({ cart: empty() }, { headers: noStore });

  try {
    const { data, token: next } = await cartApi("/cart", { token, retry: false });
    return reply(normalizeCart(data), next, auth);
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      // The token expired or was revoked: the basket is gone with it.
      const response = NextResponse.json({ cart: empty() }, { headers: noStore });
      setCartToken(response, null, auth);
      return response;
    }
    return NextResponse.json(
      { error: "Your cart is temporarily unavailable.", cart: null },
      { status: 503, headers: noStore },
    );
  }
}

export async function POST(request) {
  const limit = rateLimit(`cart-write:${clientKey(request)}`, { max: 40, windowMs: 60_000 });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!sameOrigin(request)) return forbidden();

  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { action } = payload || {};
  let { token, auth } = await heldToken();

  try {
    if (action === "clear") {
      if (!token) return reply(empty(), null, auth);
      const { token: next } = await cartApi("/cart/items", { method: "DELETE", token });
      const fresh = await cartApi("/cart", { token: next, retry: false });
      return reply(normalizeCart(fresh.data), fresh.token, auth);
    }

    if (action === "add") {
      const id = Number(payload.id);
      const quantity = Math.max(1, Math.min(999, Math.floor(Number(payload.quantity) || 1)));
      if (!Number.isSafeInteger(id) || id <= 0) {
        return NextResponse.json({ error: "Unknown product." }, { status: 400 });
      }
      // The first add mints the WooCommerce session and its Cart-Token. A signed-in customer gets their own
      // account's cart (NVM /account-cart-token), so WooCommerce knows whose it is, e.g. a member's 20%.
      if (!token && auth) {
        token = await accountApi("/account-cart-token", { auth })
          .then((r) => (typeof r?.cart_token === "string" && r.cart_token ? r.cart_token : null))
          .catch(() => null);
      }
      if (!token) {
        const started = await cartApi("/cart", { retry: false });
        token = started.token;
      }
      const result = await cartApi("/cart/add-item", { method: "POST", body: { id, quantity }, token });
      return reply(normalizeCart(result.data), result.token, auth);
    }

    if (action === "update" || action === "remove") {
      if (!token) return refusal("Your cart has expired.", 409, null, auth, empty());
      const key = String(payload.key || "");
      if (!key) return NextResponse.json({ error: "Unknown item." }, { status: 400 });

      if (action === "update") {
        const quantity = Math.floor(Number(payload.quantity));
        if (!(quantity >= 1)) return NextResponse.json({ error: "Invalid quantity." }, { status: 400 });
        const result = await cartApi("/cart/update-item", { method: "POST", body: { key, quantity }, token });
        return reply(normalizeCart(result.data), result.token, auth);
      }

      try {
        const result = await cartApi("/cart/remove-item", { method: "POST", body: { key }, token });
        return reply(normalizeCart(result.data), result.token, auth);
      } catch (error) {
        // A double tap removes the line twice; answer with the cart as it is.
        if (error.status === 409 || error.code === "woocommerce_rest_cart_invalid_key") {
          const current = await cartApi("/cart", { token, retry: false });
          return reply(normalizeCart(current.data), current.token, auth);
        }
        throw error;
      }
    }

    if (action === "apply-coupon" || action === "remove-coupon") {
      const code = String(payload.code || "").trim().slice(0, 60);
      if (!code) return NextResponse.json({ error: "Enter a code." }, { status: 400 });
      if (!token) return refusal("Add something to your cart first.", 409, null, auth);

      const path = action === "apply-coupon" ? "/cart/apply-coupon" : "/cart/remove-coupon";
      try {
        const result = await cartApi(path, { method: "POST", body: { code }, token });
        return reply(normalizeCart(result.data), result.token, auth);
      } catch (error) {
        if (error.status >= 400 && error.status < 500 && ![401, 403, 429].includes(error.status)) {
          return refusal(
            customerMessage(
              error,
              action === "apply-coupon" ? `The code "${code}" could not be applied.` : "That code could not be removed.",
            ),
            400,
            error.token || token,
            auth,
          );
        }
        throw error;
      }
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    if (error.code === "production_read_only") {
      return refusal("The cart is not connected in this environment.", 503, null, auth);
    }
    if (error.status === 401 || error.status === 403) {
      const response = refusal("Your cart session expired. Please try again.", 409, null, auth, empty());
      setCartToken(response, null, auth);
      return response;
    }
    if (error.status >= 400 && error.status < 500) {
      return refusal(customerMessage(error, "That change could not be made to your cart."), 400, error.token || token, auth);
    }
    return refusal("The store did not answer. Your cart was not changed — please try again.", 503, token, auth);
  }
}
