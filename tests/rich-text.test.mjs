import { test } from "node:test";
import assert from "node:assert/strict";
import { headingsOf, parseRichText, readingMinutes, sitePath, textOf } from "../src/lib/rich-text.js";

const OPTIONS = { siteOrigins: ["https://peaklabpeptides.com"], postSlugs: ["what-is-bpc-157", "what-is-tb-500"] };
const flat = (nodes) => JSON.stringify(nodes);

test("scripts, styles, iframes, forms and event handlers never survive", () => {
  const nodes = parseRichText(
    `<p onclick="steal()" style="color:red" class="x">Safe <script>alert(1)</script>text</p>
     <iframe src="https://evil.example"></iframe><style>p{}</style><form><input name=a></form>
     <a href="javascript:alert(1)">bad link</a><img src="javascript:x" onerror="y()">`,
    OPTIONS,
  );
  const out = flat(nodes);
  for (const bad of ["script", "alert", "iframe", "evil.example", "onclick", "style", "class", "form", "input", "javascript", "onerror"]) {
    assert.ok(!out.includes(bad), `${bad} survived: ${out}`);
  }
  assert.equal(textOf(nodes[0]), "Safe text");
  assert.deepEqual(nodes[1], { tag: "a", attrs: {}, children: ["bad link"] }); // the text stays, the link does not
});

test("WordPress links become storefront paths; other sites open in a new tab", () => {
  const nodes = parseRichText(
    `<p><a href="https://peaklabpeptides.com/products/tb-500-peptide/">TB-500</a>
     <a href="https://peaklabpeptides.com/research/what-is-bpc-157/">overview</a>
     <a href="/quality/">quality</a>
     <a href="https://pubmed.ncbi.nlm.nih.gov/123/">study</a></p>`,
    OPTIONS,
  );
  const links = nodes[0].children.filter((n) => n.tag === "a").map((n) => n.attrs);
  assert.deepEqual(links[0], { href: "/product/tb-500-peptide" });
  assert.deepEqual(links[1], { href: "/blog/what-is-bpc-157" });
  assert.deepEqual(links[2], { href: "/quality" });
  assert.deepEqual(links[3], { href: "https://pubmed.ncbi.nlm.nih.gov/123/", target: "_blank", rel: "noopener noreferrer" });
});

test("old post addresses, at the root or under a category, go to the blog", () => {
  assert.equal(sitePath("/what-is-tb-500/", OPTIONS.postSlugs), "/blog/what-is-tb-500");
  assert.equal(sitePath("/research/what-is-bpc-157/", OPTIONS.postSlugs), "/blog/what-is-bpc-157");
  assert.equal(sitePath("/certificate-of-analysis/", OPTIONS.postSlugs), "/coa");
  assert.equal(sitePath("/not-a-post/", OPTIONS.postSlugs), "/not-a-post");
});

test("headings get ids for the table of contents; h1 is demoted; tables keep their cells", () => {
  const nodes = parseRichText(
    `<h1>Title in body</h1><h2>What Is It?</h2><p>a</p><h2>What Is It?</h2><h3>Detail</h3>
     <table>\n<thead>\n<tr><th>A</th><th>B</th></tr></thead>\n<tbody><tr><td colspan="2">x</td></tr></tbody></table>`,
    OPTIONS,
  );
  assert.equal(nodes[0].tag, "h2");
  const headings = headingsOf(nodes);
  assert.deepEqual(headings.map((h) => h.id), ["title-in-body", "what-is-it", "what-is-it-2"]);
  const table = nodes.find((n) => n.tag === "table");
  assert.ok(table.children.every((c) => typeof c !== "string"), "no stray text inside the table");
  assert.equal(flat(table).includes(`"colSpan":"2"`), true);
});

test("images keep only a checked source, and can be routed through the image proxy", () => {
  const nodes = parseRichText(`<figure><img src="https://peaklabpeptides.com/wp-content/uploads/a.jpg" alt="COA" width="800" height="600" srcset="x 1x"></figure>`, {
    ...OPTIONS,
    imageSrc: (src) => `/_next/image?url=${encodeURIComponent(src)}&w=1080&q=80`,
  });
  const img = nodes[0];
  assert.equal(img.tag, "img");
  assert.deepEqual(Object.keys(img.attrs).sort(), ["alt", "height", "src", "width"]);
  assert.ok(img.attrs.src.startsWith("/_next/image?url=https%3A%2F%2Fpeaklabpeptides.com"));
});

test("empty paragraphs go and the reading time is counted", () => {
  const nodes = parseRichText(`<p>&nbsp;</p><p><br></p><p>${"word ".repeat(450)}</p>`, OPTIONS);
  assert.equal(nodes.length, 1);
  assert.equal(readingMinutes(nodes), 2);
});
