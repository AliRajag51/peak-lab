import { useEffect } from "react";
import { usePath } from "../router";
import { useSite } from "../SiteContext";
import { products } from "../data/products";
import {
  EDGETAG_URL,
  JETPACK,
  OMNISEND_BRAND,
  maybeShowSignup,
  setTrackCatalog,
  signedIn,
  trackList,
  trackPage,
  trackSelect,
  watchSignupForms,
} from "../lib/tracking";

/*
 * The scripts peaklabpeptides.com loads after the ones in <head> (src/lib/tracking.js,
 * printed by the layout): Blotout EdgeTag, Omnisend and Jetpack Stats, from the same
 * accounts, plus a page view for every page change inside the storefront. In "dry"
 * mode (development, test copies) the same queues are filled and no script is loaded.
 *
 * Product lists are read from the page the way GTM4WP reads them: every product card
 * on it after the page settles.
 */

const mode = () => (typeof window !== "undefined" && window.plTracking) || "off";

function load(id, src, attrs = {}) {
  if (document.getElementById(id)) return;
  const script = document.createElement("script");
  script.id = id;
  script.async = true;
  script.src = src;
  Object.assign(script, attrs);
  document.head.appendChild(script);
}

/* Blotout EdgeTag: its init tag, then its loader (wcbe-init-tag.js on WordPress). */
function startEdgetag(live) {
  window.edgetag =
    window.edgetag ||
    function () {
      (window.edgetag.stubs = window.edgetag.stubs || []).push(arguments);
    };
  const params = new URLSearchParams(location.search);
  window.edgetag("init", { edgeURL: EDGETAG_URL, disableConsentCheck: true, userId: params.get("et_u_id") || params.get("tag_user_id") || "" });
  window.edgetag("tag", "PageView", {}, {}, { destination: EDGETAG_URL });
  if (live) load("edgetag", `${EDGETAG_URL}/load`);
}

/* Omnisend: the account and the first page view; its launcher, as Omnisend's WooCommerce script loads it. */
function startOmnisend(live) {
  window.omnisend = window.omnisend || [];
  window.omnisend.push(["accountID", OMNISEND_BRAND]);
  window._omnisend = Object.assign({}, window._omnisend, { shopType: "api" });
  window.omnisend.push(["track", "$pageViewed"]);
  if (live) load("omnisend", `https://omnisnippet1.com/inshop/launcher-v2.js?v=${new Date().toISOString().slice(0, 13)}`);
}

/* Jetpack Stats: the click tracker, and the week's script, named as WordPress names it. */
function startJetpack(live) {
  window._stq = window._stq || [];
  window._stq.push(["clickTrackerInit", JETPACK.blog, "0"]);
  if (!live) return;
  const d = new Date();
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const y = t.getUTCFullYear();
  const week = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  load("jetpack-stats", `https://stats.wp.com/e-${y}${String(week).padStart(2, "0")}.js`, { defer: true });
}

/*
 * The Trustindex certificate badge: the loader of the client's WPCode snippet 67769, for every page.
 * It takes its own tag out of the page and adds the badge to the end of <body>, where it stays while
 * the visitor moves between pages, so it is started once per page load (the id check in load() would
 * not find the tag again). In <head>, its "Widget not found" text is never shown to a customer.
 */
const TRUSTINDEX = "https://cdn.trustindex.io/loader-cert.js?3f4123a8865b38098056f8e6231";
let badgeStarted = false;
function startBadge() {
  if (badgeStarted) return;
  badgeStarted = true;
  load("trustindex-cert", TRUSTINDEX, { defer: true });
}

/** The product slugs of the cards on the page, in page order. */
function cardSlugs() {
  const seen = [];
  document.querySelectorAll('main article a[href^="/product/"]').forEach((link) => {
    const slug = link.getAttribute("href").split(/[/?#]/)[2];
    if (slug && !seen.includes(slug)) seen.push(slug);
  });
  return seen;
}

/* The page last counted: each page is counted once, even when React runs an effect twice (development). */
let counted = null;

/* The signed-in customer, read once per visit (only when the storefront's sign-in cookie is there). */
let customer;
async function whoIsSignedIn() {
  if (customer !== undefined) return customer;
  if (!document.cookie.split("; ").some((c) => c.startsWith("wp_name="))) return (customer = null);
  try {
    const me = await fetch("/api/account/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null));
    customer = signedIn(me);
  } catch {
    customer = null;
  }
  return customer;
}

/* The scripts below are started once per page load, whatever React does with this component. */
let started = false;

export default function SiteScripts() {
  const path = usePath();
  const { gateOpen } = useSite();

  // the scripts, once
  if (!started && typeof window !== "undefined" && mode() !== "off") {
    started = true;
    setTrackCatalog(products);
    const live = mode() === "on";
    startEdgetag(live);
    startOmnisend(live);
    startJetpack(live);
  }

  // the certificate badge, on every page (not a tracking script, so test copies show it too)
  useEffect(startBadge, []);

  // each page: its view, then the products listed on it
  useEffect(() => {
    if (mode() === "off") return;
    let cancelled = false;
    whoIsSignedIn().then((user) => {
      if (cancelled || counted === path) return;
      const first = counted === null; // the page load itself, which the tags in <head> already counted
      counted = path;
      trackPage(path, user, first);
    });
    const timer = window.setTimeout(() => trackList(cardSlugs()), 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [path]);

  // a product opened from a card: GTM4WP's select_item
  useEffect(() => {
    if (mode() === "off") return;
    const onClick = (event) => {
      const link = event.target?.closest?.('main article a[href^="/product/"]');
      if (!link) return;
      const slug = link.getAttribute("href").split(/[/?#]/)[2];
      trackSelect(slug, cardSlugs().indexOf(slug) + 1);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  // Omnisend's sign-up form, only once the age gate is passed (as the WordPress gate script does)
  useEffect(() => (mode() === "off" ? undefined : watchSignupForms()), []);
  useEffect(() => {
    if (mode() === "off" || gateOpen) return;
    return maybeShowSignup();
  }, [gateOpen]);

  return null;
}
