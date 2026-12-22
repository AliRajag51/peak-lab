/*
 * The two kinds of referral live Peak Lab runs, remembered by the storefront.
 * Plain functions only: this runs in the middleware (Edge runtime), route
 * handlers and Node tests.
 *
 * 1. Affiliates (AffiliatePress). An affiliate's link carries ?afref=<affiliate>
 *    (Peak Lab's AffiliatePress setting; ?ref= is taken too, as on StrikePoint)
 *    and may add ?campaign= and ?sub_id=. src/middleware.js keeps them in one
 *    cookie for 30 days (AffiliatePress's own setting), and the first affiliate
 *    keeps the credit. The checkout handoff (api/checkout-confirm) adds them to
 *    the WordPress checkout address, where AffiliatePress records the visit and
 *    credits the order.
 *
 * 2. Refer a friend (the Peak Lab Credit plugin, "Give $25, Get $25"). A
 *    customer's link is /r/<code>. WordPress keeps the code in its own cookie
 *    "plb_ref" ("code|unix time", 30 days) and sends the visitor to /welcome.
 *    The code is a real WooCommerce coupon: $25 off a cart of $125 or more,
 *    first order only, one per customer, not combined with other codes. The
 *    storefront sets the same cookie on .peaklabpeptides.com, so the checkout
 *    on WordPress reads it and pays the friend who sent the link, and the cart
 *    route (api/cart) puts the $25 on the cart once it reaches $125.
 */

/* ---------- 1. Affiliates ---------- */

export const AFFILIATE_COOKIE = "pl_aff";
export const AFFILIATE_DAYS = 30;

const VALUE = /^[\w.@-]{1,60}$/;
const TEXT = /^[^\u0000-\u001f]{1,100}$/;

/** The affiliate in a page's address, if it has one: { afref, campaign?, sub_id? }. */
export function affiliateFrom(params) {
  const afref = (params.get("afref") ?? params.get("ref") ?? "").trim();
  if (!VALUE.test(afref)) return null;
  const campaign = params.get("campaign")?.trim();
  const sub_id = params.get("sub_id")?.trim();
  return {
    afref,
    ...(campaign && TEXT.test(campaign) ? { campaign } : {}),
    ...(sub_id && TEXT.test(sub_id) ? { sub_id } : {}),
  };
}

export const encodeAffiliate = (affiliate) => new URLSearchParams(affiliate).toString();

/** The remembered affiliate, or null. */
export function decodeAffiliate(value) {
  if (!value) return null;
  return affiliateFrom(new URLSearchParams(value));
}

/* ---------- 2. Refer a friend ---------- */

// The Peak Lab Credit plugin's own cookie name and lifetime (PLB_REFERRAL_COOKIE, _DAYS).
export const FRIEND_COOKIE = "plb_ref";
export const FRIEND_DAYS = 30;
// Set for the rest of the visit when the customer takes the $25 off their cart,
// so it is not put back (the plugin does the same with its session flag).
export const FRIEND_SKIP_COOKIE = "pl_ref_skip";

// PLB_REFEREE_DISCOUNT and PLB_REFERRAL_MIN_SUBTOTAL.
export const FRIEND_OFFER = { amount: 25, minimum: 125 };

// Where WordPress sends a friend's link, with the campaign tags it adds.
export const FRIEND_LANDING = "/welcome?utm_source=friend&utm_medium=referral&utm_campaign=refer_a_friend";

/** A referral code as WooCommerce stores it (lower case), or null when it cannot be one. */
export function friendCode(raw) {
  const code = String(raw ?? "").trim().toLowerCase();
  return /^[a-z0-9-]{3,32}$/.test(code) ? code : null;
}

/** The cookie value WordPress writes: "code|unix time". */
export const friendCookieValue = (code, now = Date.now()) => `${code}|${Math.floor(now / 1000)}`;

/** The code in the cookie, or null. */
export function friendFromCookie(value) {
  if (!value) return null;
  return friendCode(decodeURIComponent(String(value)).split("|")[0]);
}

// Link previews and crawlers follow the link too; they are not visitors.
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|slack|skype|embedly|quora|pinterest|vkshare|w3c_validator|headless/i;
export const looksLikeBot = (userAgent) => !userAgent || BOTS.test(userAgent);
