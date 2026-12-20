import { test } from "node:test";
import assert from "node:assert/strict";
import { oldLinkRedirects, nvmPathAliases } from "../src/old-links.js";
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
  for (const { source } of [...oldLinkRedirects(), ...nvmPathAliases()]) {
    assert.doesNotMatch(source, /^\/(checkout|cart|api|wp-admin|wp-login|wp-json)(\/|$)/, source);
  }
});

test("every redirect points inside this site", () => {
  for (const { destination } of [...oldLinkRedirects(), ...nvmPathAliases()]) {
    assert.match(destination, /^\/[^/]/, destination);
  }
});
