import { test } from "node:test";
import assert from "node:assert/strict";
import { safePath } from "../src/lib/wp/safe-path.js";

test("same-origin relative paths pass", () => {
  assert.equal(safePath("/cart"), "/cart");
  assert.equal(safePath("/product/glp-3?size=10mg"), "/product/glp-3?size=10mg");
  assert.equal(safePath("  /account/orders/123 "), "/account/orders/123");
});

test("open redirects are refused (NVM safe_path parity)", () => {
  for (const bad of ["//evil.com", "/\\evil.com", "/\t/evil.com", "/%0A".replace("%0A", "\n") + "/evil.com",
    "/x\\y", "https://evil.com", "evil.com", "", null, 42, "/a\x00b", "/a\x7Fb"]) {
    assert.equal(safePath(bad, "/fallback"), "/fallback", JSON.stringify(bad));
  }
});
