import test from "node:test";
import assert from "node:assert/strict";
import { bestFirst } from "../src/data/shop-order.js";

test("the shop opens with the best sellers first and still lists every product once", () => {
  const [newest, b, top, c, second, last] = ["newest", "b", "top", "c", "second", "last"].map((id) => ({ id }));
  const list = [newest, b, top, c, second, last];
  assert.deepEqual(bestFirst([top, second, c, b], list), [top, second, c, b, newest, last]);
  assert.deepEqual(bestFirst([], list), list);
});
