import { test } from "node:test";
import assert from "node:assert/strict";
import { assertAllowed, isProductionUrl } from "../src/lib/wp/production-guard.js";

const LIVE = "https://peaklabpeptides.com";
const blocked = (fn) => assert.throws(fn, (error) => error.code === "production_read_only");

test("production hosts are recognised", () => {
  assert.equal(isProductionUrl(`${LIVE}/x`), true);
  assert.equal(isProductionUrl("https://www.peaklabpeptides.com/x"), true);
  assert.equal(isProductionUrl("https://staging.example.test/x"), false);
  assert.equal(isProductionUrl("not a url"), true, "unparsable targets are never trusted");
});

// Each test sets the owner switch it needs (off unless a test turns it on).
const withLiveSessions = (fn) => {
  const before = process.env.ALLOW_LIVE_SESSIONS;
  process.env.ALLOW_LIVE_SESSIONS = "on";
  try {
    fn();
  } finally {
    if (before === undefined) delete process.env.ALLOW_LIVE_SESSIONS;
    else process.env.ALLOW_LIVE_SESSIONS = before;
  }
};
delete process.env.ALLOW_LIVE_SESSIONS;

test("anonymous product reads are always allowed on production", () => {
  assertAllowed(`${LIVE}/wp-json/wc/store/v1/products?per_page=100&page=1`, { kind: "store" });
  assertAllowed(`${LIVE}/wp-json/wc/store/v1/products/123`, { kind: "store" });
});

test("without ALLOW_LIVE_SESSIONS=on, cart routes are refused on production", () => {
  blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/cart`, { kind: "store" }));
  blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/cart/add-item`, { kind: "store", method: "POST" }));
});

test("product reads with a cart token or as writes are refused", () => {
  blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/products`, { kind: "store", token: "t" }));
  blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/products`, { kind: "store", method: "POST" }));
});

test("without ALLOW_LIVE_SESSIONS=on, NVM bridge and companion routes are refused on production", () => {
  for (const path of ["signin", "register", "lost-password", "handoff-code", "me", "health"]) {
    blocked(() => assertAllowed(`${LIVE}/wp-json/nvm/v1/${path}`, { kind: "bridge", method: "POST", credentials: true }));
  }
  blocked(() => assertAllowed(`${LIVE}/wp-json/peaklab/v1/batches`, { kind: "bridge", method: "POST", credentials: true }));
});

test("with ALLOW_LIVE_SESSIONS=on: Store API cart routes are allowed, checkout and batch never", () => {
  withLiveSessions(() => {
    assertAllowed(`${LIVE}/wp-json/wc/store/v1/cart`, { kind: "store", token: "t" });
    for (const route of ["add-item", "update-item", "remove-item", "apply-coupon", "remove-coupon", "extensions", "select-shipping-rate", "update-customer"]) {
      assertAllowed(`${LIVE}/wp-json/wc/store/v1/cart/${route}`, { kind: "store", method: "POST", token: "t" });
    }
    blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/checkout`, { kind: "store", method: "POST", token: "t" }));
    blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/batch`, { kind: "store", method: "POST", token: "t" }));
    blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/cart`, { kind: "store", method: "DELETE", token: "t" }));
    // Emptying the cart is the one delete allowed.
    assertAllowed(`${LIVE}/wp-json/wc/store/v1/cart/items`, { kind: "store", method: "DELETE", token: "t" });
    blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/cart/items/abc`, { kind: "store", method: "DELETE", token: "t" }));
    blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/cart/coupons`, { kind: "store", method: "DELETE", token: "t" }));
    blocked(() => assertAllowed(`${LIVE}/wp-json/wc/v3/orders`, { kind: "store" }));
  });
});

test("with ALLOW_LIVE_SESSIONS=on: only the owner's list of NVM routes is allowed", () => {
  withLiveSessions(() => {
    for (const path of [
      "signin", "register", "logout", "lost-password", "reset-password", "me", "me/update",
      "me/orders", "me/order", "me/addresses", "me/address", "me/password", "track-order", "account-cart-token",
    ]) {
      assertAllowed(`${LIVE}/wp-json/nvm/v1/${path}`, { kind: "bridge", method: "POST", credentials: true });
    }
    for (const path of ["handoff-code", "confirm-handoff", "redeem-code", "redeem-auth", "contact", "health", "me/downloads", "me/payment-method/delete"]) {
      blocked(() => assertAllowed(`${LIVE}/wp-json/nvm/v1/${path}`, { kind: "bridge", method: "POST", credentials: true }));
    }
    blocked(() => assertAllowed(`${LIVE}/wp-json/nvm/v1/signin`, { kind: "bridge", method: "GET", credentials: true }));
    blocked(() => assertAllowed(`${LIVE}/wp-json/peaklab/v1/batches`, { kind: "bridge", method: "POST", credentials: true }));
    blocked(() => assertAllowed(`${LIVE}/wp-admin/admin-ajax.php`, { kind: "page", method: "POST" }));
  });
});

test("companion membership routes: only with ALLOW_LIVE_SESSIONS=on and COMPANION_INSTALLED=on", () => {
  const url = (path) => `${LIVE}/wp-json/peaklab/v1/${path}`;
  const call = (path) => assertAllowed(url(path), { kind: "companion", method: "POST", credentials: true });
  withLiveSessions(() => {
    blocked(() => call("me/membership"));
    process.env.COMPANION_INSTALLED = "on";
    try {
      call("me/membership");
      call("me/membership/cancel");
      call("referral-visit"); // a friend's link (src/app/r/[code]/route.js)
      call("batches"); // the COA batch list (src/lib/coa/library.js)
      blocked(() => call("anything-else"));
      call("me/rewards"); // Rewards balance in the account
      call("me/referral"); // Refer & Earn in the account
      call("me/staff"); // the administrators' footer link
      blocked(() => assertAllowed(url("me/membership"), { kind: "companion", method: "GET", credentials: true }));
    } finally {
      delete process.env.COMPANION_INSTALLED;
    }
  });
  process.env.COMPANION_INSTALLED = "on";
  try {
    blocked(() => call("me/membership"));
  } finally {
    delete process.env.COMPANION_INSTALLED;
  }
});

test("a non-production site is not restricted", () => {
  assertAllowed("https://peaklab-test.local/wp-json/nvm/v1/signin", { kind: "bridge", method: "POST", credentials: true });
  assertAllowed("http://localhost:8080/wp-json/wc/store/v1/cart/add-item", { kind: "store", method: "POST" });
});

test("the public COA page is the only page that may be read, anonymously", () => {
  // the end of the advertised sale code
  assertAllowed(`${LIVE}/wp-json/peaklab/v1/promo`, { kind: "page" });
  blocked(() => assertAllowed(`${LIVE}/wp-json/peaklab/v1/promo?code=x`, { kind: "page" }));
  blocked(() => assertAllowed(`${LIVE}/wp-json/peaklab/v1/promo`, { kind: "page", method: "POST" }));
  assertAllowed(`${LIVE}/certificate-of-analysis/`, { kind: "page" });
  blocked(() => assertAllowed(`${LIVE}/certificate-of-analysis/?x=1`, { kind: "page" }));
  blocked(() => assertAllowed(`${LIVE}/certificate-of-analysis/`, { kind: "page", method: "POST" }));
  blocked(() => assertAllowed(`${LIVE}/certificate-of-analysis/`, { kind: "page", credentials: true }));
  blocked(() => assertAllowed(`${LIVE}/my-account/`, { kind: "page" }));
  blocked(() => assertAllowed(`${LIVE}/wp-admin/admin-ajax.php`, { kind: "page" }));
  blocked(() => assertAllowed(`${LIVE}/certificate-of-analysis/`, { kind: "store" }));
});

test("published pages may be read by slug only", () => {
  assertAllowed(`${LIVE}/wp-json/wp/v2/pages?slug=terms-of-use,guarantee&per_page=20&_fields=slug,title,content,modified`, { kind: "page" });
  blocked(() => assertAllowed(`${LIVE}/wp-json/wp/v2/pages?status=draft`, { kind: "page" }));
  blocked(() => assertAllowed(`${LIVE}/wp-json/wp/v2/pages?slug=x&context=edit`, { kind: "page" }));
  blocked(() => assertAllowed(`${LIVE}/wp-json/wp/v2/users`, { kind: "page" }));
  blocked(() => assertAllowed(`${LIVE}/wp-json/wp/v2/pages?slug=x`, { kind: "page", method: "POST" }));
});

test("blog posts are a public read: the posts list query only, never a write", () => {
  const url = (search) => `${LIVE}/wp-json/wp/v2/posts${search}`;
  assertAllowed(url("?per_page=100&page=1&_embed=wp:featuredmedia,wp:term,author&_fields=slug,date,modified,link,title,excerpt,content,_links,_embedded"), { kind: "page", method: "GET" });
  blocked(() => assertAllowed(url("?status=draft"), { kind: "page", method: "GET" }));
  blocked(() => assertAllowed(url("?per_page=1"), { kind: "page", method: "POST" }));
  blocked(() => assertAllowed(url("?per_page=1"), { kind: "page", method: "GET", credentials: true }));
});
