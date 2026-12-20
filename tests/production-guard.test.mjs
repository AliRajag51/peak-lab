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

test("anonymous product reads are the only thing allowed on production", () => {
  assertAllowed(`${LIVE}/wp-json/wc/store/v1/products?per_page=100&page=1`, { kind: "store" });
  assertAllowed(`${LIVE}/wp-json/wc/store/v1/products/123`, { kind: "store" });
});

test("cart routes are refused on production (they create WooCommerce sessions)", () => {
  blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/cart`, { kind: "store" }));
  blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/cart/add-item`, { kind: "store", method: "POST" }));
});

test("product reads with a cart token or as writes are refused", () => {
  blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/products`, { kind: "store", token: "t" }));
  blocked(() => assertAllowed(`${LIVE}/wp-json/wc/store/v1/products`, { kind: "store", method: "POST" }));
});

test("NVM bridge and companion routes are refused on production", () => {
  for (const path of ["signin", "register", "lost-password", "handoff-code", "me", "health"]) {
    blocked(() => assertAllowed(`${LIVE}/wp-json/nvm/v1/${path}`, { kind: "bridge", method: "POST", credentials: true }));
  }
  blocked(() => assertAllowed(`${LIVE}/wp-json/peaklab/v1/batches`, { kind: "bridge", method: "POST", credentials: true }));
});

test("an isolated test site is not restricted", () => {
  assertAllowed("https://peaklab-test.local/wp-json/nvm/v1/signin", { kind: "bridge", method: "POST", credentials: true });
  assertAllowed("http://localhost:8080/wp-json/wc/store/v1/cart/add-item", { kind: "store", method: "POST" });
});

test("the public COA page is the only page that may be read, anonymously", () => {
  assertAllowed(`${LIVE}/certificate-of-analysis/`, { kind: "page" });
  blocked(() => assertAllowed(`${LIVE}/certificate-of-analysis/?x=1`, { kind: "page" }));
  blocked(() => assertAllowed(`${LIVE}/certificate-of-analysis/`, { kind: "page", method: "POST" }));
  blocked(() => assertAllowed(`${LIVE}/certificate-of-analysis/`, { kind: "page", credentials: true }));
  blocked(() => assertAllowed(`${LIVE}/my-account/`, { kind: "page" }));
  blocked(() => assertAllowed(`${LIVE}/wp-admin/admin-ajax.php`, { kind: "page" }));
  blocked(() => assertAllowed(`${LIVE}/certificate-of-analysis/`, { kind: "store" }));
});
