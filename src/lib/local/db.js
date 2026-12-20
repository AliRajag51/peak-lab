import "server-only";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

/*
 * State for the local commerce emulator (src/lib/local/*): carts, accounts and
 * sessions created while developing without an isolated test WordPress.
 *
 * It lives in .local/commerce.json (git-ignored) so a dev-server restart keeps
 * your basket and test account. Nothing in it ever reaches peaklabpeptides.com,
 * and nothing in it is a real customer: accounts exist only once you register
 * one on http://localhost:3000.
 */

const FILE = path.join(process.cwd(), ".local", "commerce.json");

const blank = () => ({
  secret: randomBytes(32).toString("base64url"),
  carts: {},
  users: [],
  sessions: {},
  resets: {},
  nextUserId: 1001,
});

function load() {
  try {
    const data = JSON.parse(readFileSync(FILE, "utf8"));
    return { ...blank(), ...data };
  } catch {
    return blank();
  }
}

// One copy per server process (survives Next dev module reloads).
const g = globalThis;
g.__peakLocalDb ??= load();

export function db() {
  return g.__peakLocalDb;
}

export function save() {
  const data = g.__peakLocalDb;
  // Forget carts untouched for 48h (WooCommerce's session lifetime) and
  // expired sessions / reset keys.
  const now = Date.now();
  for (const [token, cart] of Object.entries(data.carts)) {
    if (now - (cart.updated || 0) > 48 * 3600 * 1000) delete data.carts[token];
  }
  for (const [token, session] of Object.entries(data.sessions)) {
    if (session.expires * 1000 < now) delete data.sessions[token];
  }
  for (const [key, reset] of Object.entries(data.resets)) {
    if (reset.expires < now) delete data.resets[key];
  }
  try {
    mkdirSync(path.dirname(FILE), { recursive: true });
    const temp = `${FILE}.tmp`;
    writeFileSync(temp, JSON.stringify(data, null, 1));
    renameSync(temp, FILE);
  } catch {
    /* In-memory state still works for this process. */
  }
}

/** Signing secret for cart-owner cookies when no NVM_BRIDGE_KEY exists. */
export function localSecret() {
  const data = db();
  if (!data.secret) {
    data.secret = randomBytes(32).toString("base64url");
    save();
  }
  return data.secret;
}

export const token = (bytes = 24) => randomBytes(bytes).toString("base64url");
