import test from "node:test";
import assert from "node:assert/strict";
import { sharedStateCookieOptions } from "../src/lib/wp/checkout-handoff.js";

test("the checkout secret is shared only between the store and its own www", () => {
  const live = sharedStateCookieOptions("www.peaklabpeptides.com", "https://peaklabpeptides.com");
  assert.deepEqual(live, { httpOnly: true, secure: true, sameSite: "lax", path: "/", domain: ".peaklabpeptides.com", maxAge: 120 });
  assert.equal(sharedStateCookieOptions("peak-lab.vercel.app", "https://peaklabpeptides.com"), null);
  assert.equal(sharedStateCookieOptions("www.peaklabpeptides.com.evil.test", "https://peaklabpeptides.com"), null);
  assert.equal(sharedStateCookieOptions("localhost", "https://peaklabpeptides.com"), null);
  assert.equal(sharedStateCookieOptions("www.peaklabpeptides.com", ""), null);
});
