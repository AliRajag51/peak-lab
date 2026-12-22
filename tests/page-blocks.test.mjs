import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pageBlocks, decodeHtml } from "../src/lib/wp/page-blocks.js";

test("WordPress headings, paragraphs and lists become policy blocks", () => {
  const blocks = pageBlocks(
    "<h1>Title</h1><h2>Shipping</h2><p>We ship &amp; track.</p><h4>Note</h4><ul><li>One</li><li>Two</li></ul>",
  );
  assert.deepEqual(blocks, [
    { h2: "Shipping" },
    { p: "We ship & track." },
    { h3: "Note" },
    { ul: ["One", "Two"] },
  ]);
});

test("entities are decoded", () => {
  assert.equal(decodeHtml("Monday&#8211;Saturday &#8220;x&#8221;"), "Monday–Saturday “x”");
});

test("every saved WordPress policy page converts to non-empty blocks", () => {
  const saved = JSON.parse(readFileSync(new URL("../fixtures/wp-pages/policies.json", import.meta.url), "utf8"));
  assert.equal(saved.pages.length, 9); // the eight policies and Peptide Purity Testing (quality)
  for (const page of saved.pages) {
    const blocks = pageBlocks(page.content);
    assert.ok(blocks.length > 3, page.slug);
    for (const b of blocks) assert.equal(Object.keys(b).length, 1, page.slug);
  }
});
