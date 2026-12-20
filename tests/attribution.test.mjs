/* Run with: node --test tests/*.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import {
  ATTRIBUTION_MAX_BYTES,
  attributionCookieDomain,
  attributionUpdate,
  decodeAttribution,
  detectTouch,
  encodeAttribution,
  isPageNavigation,
  sanitizeTouch,
} from "../src/lib/attribution.js";

const NOW = Date.UTC(2026, 11, 18, 12);
const page = { "sec-fetch-dest": "document", "sec-fetch-mode": "navigate" };
const h = (extra = {}) => new Headers({ ...page, ...extra });
const url = (path) => new URL(path, "https://www.peaklabpeptides.com");

function run(path, headers = {}, cookieValue = "", consentValue = "", now = NOW) {
  return attributionUpdate({ url: url(path), headers: h(headers), cookieValue, consentValue, now });
}
const read = (update) => decodeAttribution(update.set);

test("campaign tags are recorded as first and last source", () => {
  const out = read(run("/shop?utm_source=retainful&utm_medium=email&utm_campaign=dec17_drop"));
  assert.equal(out.l.t, "utm");
  assert.equal(out.l.s, "retainful");
  assert.equal(out.l.m, "email");
  assert.equal(out.l.c, "dec17_drop");
  assert.equal(out.l.p, "/shop");
  assert.deepEqual(out.f, out.l);
});

test("a direct visit sets nothing and never replaces a source", () => {
  assert.equal(run("/"), null);
  const first = run("/?utm_source=facebook&utm_medium=paid_social").set;
  assert.equal(run("/account", {}, first), null);
});

test("internal pages, payment returns and previews are not referrers", () => {
  for (const ref of [
    "https://peaklabpeptides.com/checkout/",
    "https://www.peaklabpeptides.com/shop",
    "https://secure.nmi.com/cart/cart.php",
    "https://account.venmo.com/",
    "https://peak-lab-abc.vercel.app/",
  ]) {
    assert.equal(run("/", { referer: ref }), null, ref);
  }
});

test("a later non-direct source replaces the last one, the first one stays", () => {
  const first = run("/?utm_source=google&utm_medium=cpc&utm_campaign=brand").set;
  const second = read(run("/", { referer: "https://www.bing.com/" }, first, "", NOW + 60_000));
  assert.equal(second.f.c, "brand");
  assert.equal(second.l.t, "organic");
  assert.equal(second.l.s, "bing");
});

test("search engines, referrals and click IDs are classified", () => {
  assert.equal(detectTouch(url("/"), "https://www.google.com/", NOW).t, "organic");
  const ref = detectTouch(url("/"), "https://reddit.com/r/x", NOW);
  assert.deepEqual([ref.t, ref.s, ref.m], ["referral", "reddit.com", "referral"]);
  const gclid = detectTouch(url("/?gclid=abc"), "", NOW);
  assert.deepEqual([gclid.t, gclid.s, gclid.m, gclid.g], ["utm", "google", "cpc", "gclid"]);
  const fb = detectTouch(url("/?fbclid=abc"), "", NOW);
  assert.deepEqual([fb.t, fb.s, fb.m], ["referral", "facebook.com", "referral"]);
  const fbAd = detectTouch(url("/?fbclid=abc&utm_source=facebook&utm_medium=paid_social&utm_id=123"), "", NOW);
  assert.deepEqual([fbAd.t, fbAd.s, fbAd.i], ["utm", "facebook", "123"]);
});

test("click ID values themselves are never stored", () => {
  const value = run("/?gclid=SECRET-CLICK-VALUE&utm_source=google").set;
  assert.ok(!JSON.stringify(read({ set: value })).includes("SECRET"));
});

test("Global Privacy Control and a denied choice stop it and clear the cookie", () => {
  const stored = run("/?utm_source=x").set;
  assert.equal(run("/?utm_source=x", { "sec-gpc": "1" }), null);
  assert.deepEqual(run("/", { "sec-gpc": "1" }, stored), { clear: true });
  assert.deepEqual(run("/?utm_source=x", {}, stored, "analytics=0"), { clear: true });
  assert.deepEqual(run("/?utm_source=x", {}, stored, "denied"), { clear: true });
  assert.ok(run("/?utm_source=x", {}, "", "granted").set);
});

test("prefetches and in-app data requests are ignored", () => {
  assert.equal(isPageNavigation(new Headers({ "next-router-prefetch": "1" })), false);
  assert.equal(isPageNavigation(new Headers({ rsc: "1" })), false);
  assert.equal(isPageNavigation(new Headers({ "sec-purpose": "prefetch;prerender" })), false);
  assert.equal(isPageNavigation(new Headers({ "sec-fetch-dest": "empty", "sec-fetch-mode": "cors" })), false);
  assert.equal(run("/?utm_source=x", { "sec-fetch-dest": "empty", "sec-fetch-mode": "cors" }), null);
  assert.equal(isPageNavigation(new Headers({})), true); // older browsers send no fetch metadata
});

test("values are cleaned and cut to size", () => {
  const long = "x".repeat(5000);
  const out = read(run(`/?utm_source=${long}&utm_campaign=<script>"a"</script>&utm_medium=e%0Amail`));
  assert.equal(out.l.s.length, 80);
  assert.equal(out.l.c, "scripta/script");
  assert.equal(out.l.m, "email"); // control characters are removed
  const huge = run(`/?utm_source=${long}&utm_campaign=${long}&utm_content=${long}&utm_term=${long}&utm_id=${long}`);
  assert.ok(huge.set.length <= ATTRIBUTION_MAX_BYTES);
});

test("damaged, foreign or oversized cookies are treated as empty", () => {
  for (const bad of ["", "%%%", "not-base64!", "eyJ2IjoyfQ", "x".repeat(3000), btoa('{"v":1,"f":{"t":"evil","s":"x","ts":1}}')]) {
    assert.equal(decodeAttribution(bad), null, bad);
  }
  assert.equal(sanitizeTouch({ t: "utm", s: "x", ts: "soon" }), null);
  assert.equal(sanitizeTouch({ t: "utm", s: "x", ts: NOW / 1000, p: "javascript:alert(1)" }).p, undefined);
  // A damaged cookie is replaced, not merged.
  const out = read(run("/?utm_source=new", {}, "garbage"));
  assert.equal(out.f.s, "new");
});

test("encode and decode round-trip; unicode is kept", () => {
  const touch = { t: "utm", s: "newsletter", m: "email", c: "Navidad ñ 🎄", ts: NOW / 1000 };
  const value = encodeAttribution({ v: 1, f: touch, l: touch });
  assert.match(value, /^[A-Za-z0-9_-]+$/);
  assert.equal(decodeAttribution(value).l.c, "Navidad ñ 🎄");
});

test("the cookie is shared across peaklabpeptides.com only", () => {
  assert.equal(attributionCookieDomain("www.peaklabpeptides.com"), ".peaklabpeptides.com");
  assert.equal(attributionCookieDomain("peaklabpeptides.com"), ".peaklabpeptides.com");
  assert.equal(attributionCookieDomain("peak-lab-abc.vercel.app"), undefined);
  assert.equal(attributionCookieDomain("localhost"), undefined);
});
