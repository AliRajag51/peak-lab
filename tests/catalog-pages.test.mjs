import { test } from "node:test";
import assert from "node:assert/strict";
import { readAllPages } from "../src/lib/catalog/pages.js";

const rows = (...ids) => ids.map((id) => ({ id }));
const ids = (list) => list.map((row) => row.id);
const reader = (cached, fresh = cached, total = 5) => {
  const calls = [];
  const read = async (page, again) => {
    calls.push([page, again]);
    const pages = again ? fresh : cached;
    return { data: pages[page - 1], totalPages: pages.length, total };
  };
  return { read, calls };
};

test("a complete list is read once, in WooCommerce's order", async () => {
  const { read, calls } = reader([rows(5, 4, 3), rows(2, 1)]);
  assert.deepEqual(ids(await readAllPages(read)), [5, 4, 3, 2, 1]);
  assert.equal(calls.length, 2);
});

test("a product in both pages and one in neither: the list is read again (GLP-3R, 22 Dec 2026)", async () => {
  const { read, calls } = reader([rows(5, 4, 3), rows(3, 1)], [rows(5, 4, 3), rows(2, 1)]);
  let seen = null;
  assert.deepEqual(ids(await readAllPages(read, (n) => (seen = n))), [5, 4, 3, 2, 1]);
  assert.equal(seen, 4);
  assert.deepEqual(calls.map(([, again]) => again), [false, false, true, true]);
});

test("one missing without a double is noticed by the total", async () => {
  const { read } = reader([rows(5, 4, 3), rows(1)], [rows(5, 4, 3), rows(2, 1)]);
  assert.deepEqual(ids(await readAllPages(read)), [5, 4, 3, 2, 1]);
});

test("still not complete: nothing either read had is lost, and nothing is double", async () => {
  const { read } = reader([rows(5, 4, 3), rows(3, 2)], [rows(5, 4, 3), rows(3, 1)]);
  assert.deepEqual(ids(await readAllPages(read)).sort(), [1, 2, 3, 4, 5]);
});

test("no total from the store: a list without doubles is accepted", async () => {
  const { read, calls } = reader([rows(2, 1)], undefined, NaN);
  assert.deepEqual(ids(await readAllPages(read)), [2, 1]);
  assert.equal(calls.length, 1);
});
