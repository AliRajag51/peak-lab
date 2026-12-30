import { test } from "node:test";
import assert from "node:assert/strict";
import { movedProducts, oldLinkRedirects, nvmPathAliases } from "../src/old-links.js";
import config from "../next.config.js";

test("the WordPress 301 map is off unless OLD_LINKS=on", async () => {
  const previous = process.env.OLD_LINKS;
  delete process.env.OLD_LINKS;
  const sources = (await config("phase-production-build").redirects()).map((r) => r.source);
  assert.ok(!sources.includes("/products/:slug/:rest*"), "map must not be active by default");
  process.env.OLD_LINKS = "on";
  const active = (await config("phase-production-build").redirects()).map((r) => r.source);
  assert.ok(active.includes("/products/:slug/:rest*"));
  if (previous === undefined) delete process.env.OLD_LINKS;
  else process.env.OLD_LINKS = previous;
});

test("no redirect ever touches checkout, cart, API or WordPress admin paths", () => {
  for (const { source } of [...movedProducts(), ...oldLinkRedirects(), ...nvmPathAliases()]) {
    assert.doesNotMatch(source, /^\/(checkout|cart|api|wp-admin|wp-login|wp-json)(\/|$)/, source);
  }
});

test("every redirect points inside this site", () => {
  for (const { destination } of [...movedProducts(), ...oldLinkRedirects(), ...nvmPathAliases()]) {
    assert.match(destination, /^\/[^/]/, destination);
  }
});

test("sign-in addresses open the account page; a reset link keeps its own page", () => {
  const all = nvmPathAliases();
  assert.equal(all.find((r) => r.source === "/login").destination, "/account");
  assert.equal(all.find((r) => r.source === "/register").destination, "/account");
  const lost = all.filter((r) => r.source === "/lost-password");
  assert.deepEqual(lost.map((r) => r.destination), ["/account/reset-password", "/account/lost-password"]);
  assert.equal(lost[0].has[0].key, "key", "the link with a key is matched first");
});

test("a product that got its earlier address back is reached from the one in between, without a loop", async () => {
  const moved = movedProducts();
  assert.deepEqual(moved[0], {
    source: "/product/mt-2-melanotan-2-10mg-research-atomizer",
    destination: "/product/mt-2-melanotan-2-10mg-spray",
    permanent: true,
  });
  const from = new Set(moved.map((rule) => rule.source));
  assert.ok(moved.every((rule) => !from.has(rule.destination)));
  const served = await config("phase-production-build").redirects();
  assert.ok(served.some((rule) => rule.source === moved[0].source));
});
