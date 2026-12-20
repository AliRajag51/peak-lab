/*
 * When may the storefront ask the live store for the catalogue again?
 *
 *  - Never more than once per `revalidateMs` (one hour by default), whether
 *    the last attempt worked or not.
 *  - After a slow or failed read the store is left alone outside its quiet
 *    hours (default 01:00–06:00 America/New_York, the US store's night); the
 *    last good copy keeps being served meanwhile.
 *
 * Pure: the clock and settings are passed in, so it is tested directly.
 */

/** "1-6" -> { from: 1, to: 6 } (hours, local to the zone; to is exclusive). */
export function parseQuietHours(text = "1-6") {
  const match = String(text).match(/^\s*(\d{1,2})\s*-\s*(\d{1,2})\s*$/);
  const from = match ? Number(match[1]) : 1;
  const to = match ? Number(match[2]) : 6;
  return from >= 0 && from <= 23 && to >= 0 && to <= 24 ? { from, to } : { from: 1, to: 6 };
}

export function hourIn(date, timeZone) {
  const hour = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(date);
  return Number(hour) % 24;
}

export function inQuietWindow(date, { from, to }, timeZone = "America/New_York") {
  const hour = hourIn(date, timeZone);
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

/**
 * state: { fetchedAt (ms|null), lastAttempt (ms|null), slow (bool) }
 * Returns { due, reason }.
 */
export function refreshDue(state, now, { revalidateMs, quiet, timeZone }) {
  const fetchedAt = Number(state?.fetchedAt) || 0;
  const lastAttempt = Number(state?.lastAttempt) || 0;
  if (fetchedAt && now - fetchedAt < revalidateMs) return { due: false, reason: "fresh" };
  if (lastAttempt && now - lastAttempt < revalidateMs) return { due: false, reason: "attempted_recently" };
  if (state?.slow && !inQuietWindow(new Date(now), quiet, timeZone)) return { due: false, reason: "waiting_for_quiet_hours" };
  return { due: true, reason: state?.slow ? "quiet_hours_retry" : "stale" };
}
