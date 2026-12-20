import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWiserSummary } from "../src/lib/reviews/parse-wiser.js";

test("WiserReview totals are read from the embed script", () => {
  const script = 'x={"htmlPopup":"","dataCount":{"_id":"a","avgrtng":4.9,"prtng":535,"str5":481,"aitopics":[],"udt":"2026-12-20T01:18:35.904Z"},"data":[]}';
  assert.deepEqual(parseWiserSummary(script), { rating: 4.9, count: 535, updatedAt: "2026-12-20T01:18:35.904Z" });
});

test("missing or broken totals give null, never a made-up number", () => {
  assert.equal(parseWiserSummary("no data here"), null);
  assert.equal(parseWiserSummary('"dataCount":{"avgrtng":"x","prtng":535}'), null);
  assert.equal(parseWiserSummary('"dataCount":{"avgrtng":4.9,"prtng":-1}'), null);
  assert.equal(parseWiserSummary('"dataCount":{"avgrtng":4.9,'), null);
});
