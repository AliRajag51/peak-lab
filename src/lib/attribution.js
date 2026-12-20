/*
 * First-party campaign attribution.
 *
 * WooCommerce and Metorik decide where an order came from with cookies they set
 * on the checkout domain, the first time a visitor reaches WordPress. On this
 * site that is the checkout itself, reached by a server handoff with no
 * referrer and no campaign tags, so every order looked "direct".
 *
 * The storefront now remembers the source itself: on each page load it reads
 * the campaign tags, click IDs and outside referrer, and keeps the first and
 * the last non-direct source in one cookie that the whole peaklabpeptides.com
 * domain can read. WordPress reads it when an order is created, with the
 * log-only reader prepared in integrations/wordpress/peak-lab-attribution-bridge.php
 * (NOT installed; production change R6 in docs/production-requirements.md).
 * Until then the cookie is simply unused.
 *
 * Same rules as the reference storefront's attribution module; Peak Lab hosts.
 *
 * - A direct visit never replaces a source.
 * - Our own domains and the payment pages never count as a referrer.
 * - Global Privacy Control, or a "denied" analytics choice, stops it and
 *   removes the cookie.
 * - Every value is checked and cut to size; nothing personal is kept.
 *
 * Plain functions only: this runs in the middleware (Edge runtime) and in
 * Node tests.
 */

export const ATTRIBUTION_COOKIE = "pl_attr";
export const CONSENT_COOKIE = "pl_consent";
export const ATTRIBUTION_MAX_AGE = 60 * 60 * 24 * 90; // 90 days
export const ATTRIBUTION_MAX_BYTES = 1200;
const VERSION = 1;

/* Hosts that are part of the purchase, never a traffic source. */
const INTERNAL_HOSTS = [
  "peaklabpeptides.com", // storefront (www) and the WooCommerce checkout
  "vercel.app", // previews
  "localhost",
];
/* Payment pages a buyer passes through and returns from. */
const PAYMENT_HOSTS = [
  "nmi.com", // Secure PCI Gateway for NMI
  "transactiongateway.com",
  "zellepay.com",
  "venmo.com",
  "cash.app",
  "paypal.com",
  "stripe.com",
];
const SEARCH_ENGINES = [
  [/(^|\.)google\.[a-z.]+$/, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)yahoo\.[a-z.]+$/, "yahoo"],
  [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/(^|\.)yandex\.[a-z.]+$/, "yandex"],
  [/(^|\.)baidu\.com$/, "baidu"],
  [/(^|\.)ecosia\.org$/, "ecosia"],
  [/(^|\.)search\.brave\.com$/, "brave"],
];
/* Click IDs: name -> [source, medium] when no utm_source is present. fbclid is
   added to every Facebook link, paid or not, so it alone means a referral. */
const CLICK_IDS = {
  gclid: ["google", "cpc"],
  gbraid: ["google", "cpc"],
  wbraid: ["google", "cpc"],
  msclkid: ["bing", "cpc"],
  ttclid: ["tiktok", "cpc"],
  fbclid: ["facebook.com", "referral"],
};

const LIMITS = { s: 80, m: 60, c: 120, n: 120, k: 100, i: 60, g: 10, r: 120, p: 200 };
const TYPES = new Set(["utm", "organic", "referral"]);

/** A safe short string: printable characters only, trimmed and cut to size. */
export function clean(value, max) {
  if (typeof value !== "string") return "";
  // Drop control characters and anything that could break a cookie or a log line.
  const text = value
    .replace(/[\u0000-\u001f\u007f-\u009f<>"\\`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.slice(0, max);
}

function hostOf(value) {
  try {
    return new URL(value).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function matchesHost(host, list) {
  return list.some((entry) => host === entry || host.endsWith("." + entry));
}

export function isInternalHost(host) {
  return !host || matchesHost(host, INTERNAL_HOSTS) || matchesHost(host, PAYMENT_HOSTS);
}

/**
 * The source of this page load, or null when it is direct, internal or a
 * payment return. `url` is a URL, `referrer` the Referer header (or "").
 */
export function detectTouch(url, referrer, now = Date.now()) {
  const q = url.searchParams;
  const get = (key) => q.get(key) || "";
  const path = clean(url.pathname, LIMITS.p);
  const refHost = hostOf(referrer);
  const external = refHost && !isInternalHost(refHost) ? refHost : "";
  const clickId = Object.keys(CLICK_IDS).find((key) => q.has(key)) || "";
  const ts = Math.floor(now / 1000);

  const hasUtm = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id"].some(
    (key) => get(key),
  );
  const paidClick = clickId && clickId !== "fbclid";

  if (hasUtm || paidClick) {
    const [clickSource, clickMedium] = clickId ? CLICK_IDS[clickId] : ["", ""];
    return finish({
      t: "utm",
      s: get("utm_source") || clickSource || external || "(none)",
      m: get("utm_medium") || clickMedium || "(none)",
      c: get("utm_campaign"),
      n: get("utm_content"),
      k: get("utm_term"),
      i: get("utm_id"),
      g: clickId,
      r: external,
      p: path,
      ts,
    });
  }

  if (external) {
    const engine = SEARCH_ENGINES.find(([pattern]) => pattern.test(external));
    if (engine) {
      return finish({ t: "organic", s: engine[1], m: "organic", g: clickId, r: external, p: path, ts });
    }
    return finish({ t: "referral", s: external, m: "referral", g: clickId, r: external, p: path, ts });
  }

  if (clickId === "fbclid") {
    // A Facebook link whose referrer was stripped (in-app browser, Safari).
    return finish({ t: "referral", s: "facebook.com", m: "referral", g: clickId, p: path, ts });
  }

  return null;
}

/** One touch, every field checked and cut; null if it is not usable. */
export function sanitizeTouch(touch) {
  if (!touch || typeof touch !== "object" || Array.isArray(touch)) return null;
  if (!TYPES.has(touch.t)) return null;
  const out = { t: touch.t };
  for (const [key, max] of Object.entries(LIMITS)) {
    const value = clean(touch[key], max);
    if (value) out[key] = value;
  }
  if (!out.s) return null;
  if (out.p && !out.p.startsWith("/")) delete out.p;
  if (out.g && !(out.g in CLICK_IDS)) delete out.g;
  const ts = Number(touch.ts);
  if (!Number.isSafeInteger(ts) || ts < 1_500_000_000 || ts > 4_000_000_000) return null;
  out.ts = ts;
  return out;
}

function finish(touch) {
  return sanitizeTouch(touch);
}

/* ------------------------------------------------------------ cookie value */

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "===".slice((base64.length + 3) % 4));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

/** The stored record, or null when the cookie is missing, damaged or too large. */
export function decodeAttribution(value) {
  if (typeof value !== "string" || !value || value.length > ATTRIBUTION_MAX_BYTES * 2) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const data = JSON.parse(fromBase64Url(value));
    if (!data || typeof data !== "object" || data.v !== VERSION) return null;
    const first = sanitizeTouch(data.f);
    const last = sanitizeTouch(data.l);
    if (!first && !last) return null;
    return { v: VERSION, f: first || last, l: last || first };
  } catch {
    return null;
  }
}

/** The cookie value for a record, shrunk to fit the size limit. */
export function encodeAttribution(record) {
  let first = sanitizeTouch(record?.f);
  let last = sanitizeTouch(record?.l);
  if (!first && !last) return null;
  first = first || last;
  last = last || first;
  // Very long tags: drop the first source's details, then keep only the last
  // source (decoding treats it as both), then its optional details too.
  const brief = (touch) => ({ ...touch, p: undefined, n: undefined, k: undefined, r: undefined });
  const same = JSON.stringify(first) === JSON.stringify(last);
  const attempts = [
    same ? { v: VERSION, l: last } : { v: VERSION, f: first, l: last },
    { v: VERSION, f: brief(first), l: last },
    { v: VERSION, l: last },
    { v: VERSION, l: brief(last) },
  ];
  for (const attempt of attempts) {
    const encoded = toBase64Url(JSON.stringify(attempt));
    if (encoded.length <= ATTRIBUTION_MAX_BYTES) return encoded;
  }
  return null;
}

/**
 * The new record after this page load: the first source is kept, the last
 * source is replaced only by another non-direct one.
 */
export function mergeAttribution(existing, touch) {
  if (!touch) return null;
  return { v: VERSION, f: existing?.f || touch, l: touch };
}

/* --------------------------------------------------------------- requests */

/**
 * Is this a real page load in the browser (not a prefetch or an in-app data
 * request)? Next.js hides its own router headers (rsc, next-router-prefetch)
 * from middleware, so the browser's fetch metadata does the real work: an
 * in-app request is sec-fetch-dest "empty", a page load "document".
 */
export function isPageNavigation(headers) {
  const purpose = `${headers.get("sec-purpose") || ""} ${headers.get("purpose") || ""}`;
  if (/prefetch|prerender/i.test(purpose)) return false;
  if (headers.get("next-router-prefetch") || headers.get("rsc") || headers.get("next-action")) return false;
  const dest = headers.get("sec-fetch-dest");
  if (dest && dest !== "document") return false;
  const mode = headers.get("sec-fetch-mode");
  if (mode && mode !== "navigate") return false;
  return true;
}

/** Global Privacy Control, or a stored "denied" analytics choice. */
export function trackingRefused(headers, consentValue) {
  if (headers.get("sec-gpc") === "1") return true;
  return typeof consentValue === "string" && /(^|[,;|])\s*(denied|analytics=0)\s*($|[,;|])/i.test(consentValue);
}

/** Where the cookie is shared: the whole site in production, the host elsewhere. */
export function attributionCookieDomain(hostname) {
  const host = String(hostname || "").toLowerCase();
  return host === "peaklabpeptides.com" || host.endsWith(".peaklabpeptides.com")
    ? ".peaklabpeptides.com"
    : undefined;
}

/**
 * What to do with the cookie for this request: { set: value } to store,
 * { clear: true } to remove it, or null to leave it alone.
 */
export function attributionUpdate({ url, headers, cookieValue, consentValue, now = Date.now() }) {
  if (trackingRefused(headers, consentValue)) return cookieValue ? { clear: true } : null;
  if (!isPageNavigation(headers)) return null;
  const touch = detectTouch(url, headers.get("referer") || "", now);
  if (!touch) return null;
  const next = encodeAttribution(mergeAttribution(decodeAttribution(cookieValue), touch));
  if (!next || next === cookieValue) return null;
  return { set: next };
}
