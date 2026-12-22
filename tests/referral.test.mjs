import { test } from "node:test";
import assert from "node:assert/strict";
import {
  affiliateFrom,
  decodeAffiliate,
  encodeAffiliate,
  friendCode,
  friendCookieValue,
  friendFromCookie,
  looksLikeBot,
  FRIEND_COOKIE,
  FRIEND_LANDING,
  FRIEND_OFFER,
} from "../src/lib/referral.js";

const params = (search) => new URLSearchParams(search);

test("an affiliate link is read from ?afref= (AffiliatePress), or ?ref=", () => {
  assert.deepEqual(affiliateFrom(params("afref=jane")), { afref: "jane" });
  assert.deepEqual(affiliateFrom(params("ref=jane.doe@lab")), { afref: "jane.doe@lab" });
  assert.deepEqual(affiliateFrom(params("afref=7&campaign=spring sale&sub_id=ig")), {
    afref: "7",
    campaign: "spring sale",
    sub_id: "ig",
  });
});

test("anything that is not an affiliate is ignored", () => {
  assert.equal(affiliateFrom(params("")), null);
  assert.equal(affiliateFrom(params("afref=")), null);
  assert.equal(affiliateFrom(params("afref=<script>")), null);
  assert.equal(affiliateFrom(params(`afref=${"a".repeat(61)}`)), null);
  // a bad campaign is dropped, the affiliate kept
  assert.deepEqual(affiliateFrom(params("afref=jane&campaign=b%01ad")), { afref: "jane" });
});

test("the affiliate cookie round-trips", () => {
  const affiliate = { afref: "jane", campaign: "spring" };
  assert.deepEqual(decodeAffiliate(encodeAffiliate(affiliate)), affiliate);
  assert.equal(decodeAffiliate(""), null);
  assert.equal(decodeAffiliate(undefined), null);
});

test("a friend's code is read the way WooCommerce stores it", () => {
  assert.equal(friendCode("Jorge-KQS"), "jorge-kqs");
  assert.equal(friendCode("  alpine-x83 "), "alpine-x83");
  assert.equal(friendCode("ab"), null);
  assert.equal(friendCode("no spaces"), null);
  assert.equal(friendCode("../etc"), null);
  assert.equal(friendCode("x".repeat(33)), null);
});

test("the friend cookie is the Peak Lab Credit plugin's own: plb_ref = code|unix time", () => {
  assert.equal(FRIEND_COOKIE, "plb_ref");
  const value = friendCookieValue("jorge-kqs", Date.UTC(2026, 11, 22));
  assert.equal(value, `jorge-kqs|${Date.UTC(2026, 11, 22) / 1000}`);
  assert.equal(friendFromCookie(value), "jorge-kqs");
  assert.equal(friendFromCookie(encodeURIComponent(value)), "jorge-kqs"); // as a browser may send it
  assert.equal(friendFromCookie("jorge-kqs"), "jorge-kqs"); // no time
  assert.equal(friendFromCookie("bad code|1"), null);
  assert.equal(friendFromCookie(""), null);
});

test("the offer and landing page match WordPress", () => {
  assert.deepEqual(FRIEND_OFFER, { amount: 25, minimum: 125 });
  const landing = new URL(FRIEND_LANDING, "https://www.peaklabpeptides.com");
  assert.equal(landing.pathname, "/welcome");
  assert.equal(landing.searchParams.get("utm_source"), "friend");
  assert.equal(landing.searchParams.get("utm_medium"), "referral");
  assert.equal(landing.searchParams.get("utm_campaign"), "refer_a_friend");
});

test("link previews are not counted as visits", () => {
  assert.equal(looksLikeBot("facebookexternalhit/1.1"), true);
  assert.equal(looksLikeBot("WhatsApp/2.23"), true);
  assert.equal(looksLikeBot("Slackbot-LinkExpanding 1.0"), true);
  assert.equal(looksLikeBot(""), true);
  assert.equal(looksLikeBot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1"), false);
});
