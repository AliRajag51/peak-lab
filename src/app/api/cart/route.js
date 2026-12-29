import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { accountApi, cartApi, commerceMode } from "@/lib/wp/commerce";
import { normalizeCart, EMPTY_CART } from "@/lib/wp/cart";
import { AUTH_COOKIE, TOKEN_COOKIE, cartOwnerMatches, setCartToken } from "@/lib/wp/session";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";
import { FRIEND_COOKIE, FRIEND_OFFER, FRIEND_SKIP_COOKIE, friendFromCookie } from "@/lib/referral";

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
 *
 * A friend's $25 (src/lib/referral.js): with a friend's code saved, the code
 * goes on the cart once it reaches $125, as the Peak Lab Credit plugin does on
 * WordPress, unless the customer chose another code or took the $25 off (then
 * it stays off for this visit). WooCommerce decides whether the code is valid
 * (first order only); a refusal is shown once and not tried again.
 */

const noStore = { "Cache-Control": "private, no-store" };

async function heldToken() {
  const jar = await cookies();
  const auth = jar.get(AUTH_COOKIE)?.value || null;
  const saved = friendFromCookie(jar.get(FRIEND_COOKIE)?.value);
  return {
    auth,
    token: cartOwnerMatches(jar, auth) ? jar.get(TOKEN_COOKIE)?.value || null : null,
    saved,
    // The friend's code the cart may still take; not after the customer took it off.
    friend: saved && jar.get(FRIEND_SKIP_COOKIE)?.value !== saved ? saved : null,
  };
}

const SKIP = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" };

/* Puts the friend's $25 on the cart when it qualifies. { result, refused } */
async function withFriend(result, friend) {
  if (!friend || !result?.data) return { result };
  const cart = normalizeCart(result.data);
  if (!cart.items.length || cart.coupons.length) return { result }; // empty, already on, or another code chosen
  if (cart.subtotal < FRIEND_OFFER.minimum) return { result };
  try {
    return { result: await cartApi("/cart/apply-coupon", { method: "POST", body: { code: friend }, token: result.token }) };
  } catch (error) {
    if (error.status >= 400 && error.status < 500 && ![401, 403, 429].includes(error.status)) {
      return { result, refused: customerMessage(error, "Your friend's $25 is for a first order only.") };
    }
    return { result }; // WordPress did not answer: the next change tries again
  }
}

/* The cart for the browser, with the friend's offer described. */
function present(cart, held, refused) {
  if (!held.saved) return cart;
  const coupons = cart.coupons.map((coupon) =>
    coupon.code.toLowerCase() === held.saved ? { ...coupon, friend: true } : coupon,
  );
  return {
    ...cart,
    coupons,
    friend: {
      ...FRIEND_OFFER,
      applied: coupons.some((coupon) => coupon.friend),
      off: !held.friend || Boolean(refused),
      ...(refused ? { message: refused } : {}),
    },
  };
}

/* Answers with the cart after a change, the friend's $25 put on first when it qualifies. */
async function answer(result, held, { offer = true } = {}) {
  const { result: final, refused } = offer ? await withFriend(result, held.friend) : { result };
  const response = reply(present(normalizeCart(final.data), held, refused), final.token, held.auth);
  if (refused) response.cookies.set(FRIEND_SKIP_COOKIE, held.friend, SKIP);
  return response;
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
  const held = await heldToken();
  const { token, auth } = held;

  // No cart yet: say so without minting a WooCommerce session for every visitor.
  if (!token) return NextResponse.json({ cart: present(empty(), held) }, { headers: noStore });

  try {
    return await answer(await cartApi("/cart", { token, retry: false }), held);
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
  const held = await heldToken();
  let { token, auth } = held;

  try {
    if (action === "clear") {
      if (!token) return reply(empty(), null, auth);
      const { token: next } = await cartApi("/cart/items", { method: "DELETE", token });
      const fresh = await cartApi("/cart", { token: next, retry: false });
      return answer(fresh, held, { offer: false });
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
        try {
          // One request: WordPress starts the cart and adds to it (X-PL-New-Cart).
          return await answer(await cartApi("/cart/add-item", { method: "POST", body: { id, quantity }, newCart: true }), held);
        } catch (error) {
          // Refused for want of a cart token, so nothing was added: a WordPress without our plugin. The cart first, then.
          if (error.status !== 401 && error.code !== "woocommerce_rest_missing_nonce") throw error;
        }
        const started = await cartApi("/cart", { retry: false });
        token = started.token;
      }
      const result = await cartApi("/cart/add-item", { method: "POST", body: { id, quantity }, token });
      return await answer(result, held);
    }

    if (action === "update" || action === "remove") {
      if (!token) return refusal("Your cart has expired.", 409, null, auth, empty());
      const key = String(payload.key || "");
      if (!key) return NextResponse.json({ error: "Unknown item." }, { status: 400 });

      if (action === "update") {
        const quantity = Math.floor(Number(payload.quantity));
        if (!(quantity >= 1)) return NextResponse.json({ error: "Invalid quantity." }, { status: 400 });
        const result = await cartApi("/cart/update-item", { method: "POST", body: { key, quantity }, token });
        return await answer(result, held);
      }

      try {
        const result = await cartApi("/cart/remove-item", { method: "POST", body: { key }, token });
        return await answer(result, held);
      } catch (error) {
        // A double tap removes the line twice; answer with the cart as it is.
        if (error.status === 409 || error.code === "woocommerce_rest_cart_invalid_key") {
          const current = await cartApi("/cart", { token, retry: false });
          return await answer(current, held);
        }
        throw error;
      }
    }

    if (action === "gifts") {
      // The gifts wanted at one level, all of them (the Gift Tiers plugin checks what the order has earned).
      if (!token) return refusal("Your cart has expired.", 409, null, auth, empty());
      const ids = Array.isArray(payload.ids) ? payload.ids.map(Number).filter(Number.isSafeInteger).slice(0, 20) : [];
      const data = { level: Math.floor(Number(payload.level)) || 0, ids };
      return await answer(await cartApi("/cart/extensions", { method: "POST", body: { namespace: "gift-tiers", data }, token }), held);
    }

    if (action === "apply-coupon" || action === "remove-coupon") {
      const code = String(payload.code || "").trim().slice(0, 60);
      if (!code) return NextResponse.json({ error: "Enter a code." }, { status: 400 });
      if (!token) return refusal("Add something to your cart first.", 409, null, auth);

      const path = action === "apply-coupon" ? "/cart/apply-coupon" : "/cart/remove-coupon";
      const friendsCode = held.saved && code.toLowerCase() === held.saved;
      try {
        const result = await cartApi(path, { method: "POST", body: { code }, token });
        if (action === "remove-coupon" && friendsCode) {
          // Taken off on purpose: it stays off for this visit (the plugin notes the same on WordPress).
          const response = await answer(result, { ...held, friend: null }, { offer: false });
          response.cookies.set(FRIEND_SKIP_COOKIE, held.saved, SKIP);
          return response;
        }
        if (action === "apply-coupon" && friendsCode) {
          const response = await answer(result, { ...held, friend: held.saved }, { offer: false });
          response.cookies.set(FRIEND_SKIP_COOKIE, "", { ...SKIP, maxAge: 0 });
          return response;
        }
        // A code of the customer's own choosing: the friend's $25 is not pushed in after it.
        return await answer(result, held, { offer: action === "remove-coupon" });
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
    if (error.code === "store_not_connected") {
      // A copy of the site without the store settings (WOOCOMMERCE_URL): it shows the shop, but cannot take orders.
      return refusal("Ordering isn't connected on this version of the site yet.", 503, null, auth);
    }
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
