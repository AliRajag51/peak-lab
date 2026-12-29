import test from "node:test";
import assert from "node:assert/strict";
import { comingFor, newArrivals } from "../src/lib/incoming.js";

const incoming = [{ id: 11, quantity: 2 }, { id: 12, quantity: 1 }];

test("more of a line already in the cart counts on that line", () => {
  assert.equal(comingFor(incoming, { id: 11 }), 2);
  assert.equal(comingFor(incoming, { id: 99 }), 0);
  assert.equal(comingFor(incoming, { id: 11, free: true }), 0);
});

test("only products that are not in the cart yet get a row of their own; a free gift is not one", () => {
  assert.deepEqual(newArrivals(incoming, [{ id: 11 }]).map((item) => item.id), [12]);
  assert.deepEqual(newArrivals(incoming, [{ id: 11, free: true }]).map((item) => item.id), [11, 12]);
});
