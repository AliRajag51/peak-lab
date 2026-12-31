import { test } from "node:test";
import assert from "node:assert/strict";
import { parseQuietHours, inQuietWindow, refreshDue } from "../src/lib/catalog/refresh-policy.js";

const HOUR = 3_600_000;
const POLICY = { revalidateMs: HOUR, quiet: parseQuietHours("1-6"), timeZone: "America/New_York" };
// 2026-12-21 08:00 UTC = 03:00 New York (quiet); 21:00 UTC = 16:00 New York (busy).
const QUIET = Date.UTC(2026, 11, 21, 8);
const BUSY = Date.UTC(2026, 11, 21, 21);

test("quiet window is read in the store's time zone", () => {
  assert.equal(inQuietWindow(new Date(QUIET), POLICY.quiet), true);
  assert.equal(inQuietWindow(new Date(BUSY), POLICY.quiet), false);
  assert.equal(inQuietWindow(new Date(Date.UTC(2026, 11, 21, 3)), parseQuietHours("22-2")), true, "wraps midnight (22:00 NY)");
  assert.deepEqual(parseQuietHours("nonsense"), { from: 1, to: 6 });
});

test("a fresh copy is never refreshed within the hour", () => {
  assert.equal(refreshDue({ fetchedAt: BUSY - 10 * 60_000 }, BUSY, POLICY).due, false);
  assert.equal(refreshDue({ fetchedAt: BUSY - 2 * HOUR }, BUSY, POLICY).due, true);
});

test("at most one attempt an hour, even after a failure", () => {
  assert.equal(refreshDue({ lastAttempt: QUIET - 5 * 60_000, slow: true }, QUIET, POLICY).reason, "attempted_recently");
});

test("after a slow read, retries wait for quiet hours", () => {
  const state = { fetchedAt: BUSY - 5 * HOUR, lastAttempt: BUSY - 2 * HOUR, slow: true };
  assert.deepEqual(refreshDue(state, BUSY, POLICY), { due: false, reason: "waiting_for_quiet_hours" });
  assert.equal(refreshDue({ ...state, fetchedAt: QUIET - 5 * HOUR, lastAttempt: QUIET - 2 * HOUR }, QUIET, POLICY).due, true);
});

test("first read with nothing saved is allowed when not marked slow", () => {
  assert.equal(refreshDue({}, BUSY, POLICY).due, true);
});

test("a change WordPress reports is read at once, but not over and over", () => {
  const state = { fetchedAt: BUSY - 60_000, lastAttempt: BUSY - 60_000 };
  assert.equal(refreshDue(state, BUSY, { ...POLICY, changedAt: BUSY - 1000 }).reason, "changed");
  assert.equal(refreshDue(state, BUSY, { ...POLICY, changedAt: BUSY - 90_000 }).due, false, "the copy is newer than the change");
  assert.equal(refreshDue({ ...state, lastAttempt: BUSY - 5000 }, BUSY, { ...POLICY, changedAt: BUSY - 1000 }).due, false, "tried 5 seconds ago");
  assert.equal(refreshDue({ ...state, slow: true, lastAttempt: BUSY - 30_000 }, BUSY, { ...POLICY, changedAt: BUSY }).due, false, "a slow store is left alone for a minute");
});
