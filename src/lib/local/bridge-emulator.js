import "server-only";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { db, localSecret, save, token as newToken } from "./db";

/*
 * Local stand-in for NVM Headless Core 2.3.13 account routes (/wp-json/nvm/v1),
 * used only while no isolated test WordPress is configured.
 *
 * Request and response shapes follow the plugin's own handlers (rest_signin,
 * issue_session, user_payload, rest_my_orders/order_summary, rest_my_order,
 * address_shape, rest_my_addresses, rest_track_order), so the account routes
 * and screens run unchanged against the real bridge later.
 *
 * There are no sample customers: an account exists only after you register
 * one on localhost. No orders exist either — orders are only ever placed on
 * WooCommerce's native checkout — so order lists are honestly empty here.
 * Passwords are stored as scrypt hashes in .local/commerce.json.
 */

const SESSION_DAYS = 14;

function fail(status, code, message, extra = {}) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  Object.assign(error, extra);
  return error;
}

const hashPassword = (password, salt = newToken(12)) =>
  `${salt}$${scryptSync(String(password), salt, 32).toString("base64url")}`;

function passwordMatches(stored, password) {
  const [salt, hash] = String(stored || "").split("$");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash);
  const actual = Buffer.from(scryptSync(String(password), salt, 32).toString("base64url"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const userPayload = (user) => ({
  id: user.id,
  email: user.email,
  display_name: user.display_name || [user.first_name, user.last_name].filter(Boolean).join(" ") || user.email,
  first_name: user.first_name || "",
  last_name: user.last_name || "",
});

const ADDRESS_KEYS = ["first_name", "last_name", "company", "address_1", "address_2", "city", "state", "postcode", "country"];

function addressShape(address = {}, withEmail) {
  const out = {};
  for (const key of ADDRESS_KEYS) out[key] = String(address[key] ?? "");
  out.email = withEmail ? String(address.email ?? "") : "";
  out.phone = String(address.phone ?? "");
  return out;
}

/* WordPress auth cookie format: login|expiration|token|hmac. */
function issueSession(user, cartToken = "") {
  const expires = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400;
  const sessionToken = newToken(24);
  const login = `local-${user.id}`;
  const mac = createHmac("sha256", localSecret()).update(`${login}|${expires}|${sessionToken}`).digest("base64url");
  db().sessions[sessionToken] = { userId: user.id, expires };
  save();
  const session = { auth: `${login}|${expires}|${sessionToken}|${mac}`, expires, user: userPayload(user) };
  if (cartToken && db().carts[cartToken]) session.cart_token = cartToken;
  return session;
}

function userFromAuth(auth) {
  const [login, expires, sessionToken, mac] = String(auth || "").split("|");
  if (!login || !expires || !sessionToken || !mac) return null;
  const expected = createHmac("sha256", localSecret()).update(`${login}|${expires}|${sessionToken}`).digest("base64url");
  if (expected.length !== mac.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(mac))) return null;
  const session = db().sessions[sessionToken];
  if (!session || session.expires * 1000 < Date.now()) return null;
  return db().users.find((user) => user.id === session.userId) || null;
}

function requireUser(body) {
  const user = userFromAuth(body.auth);
  if (!user) throw fail(401, "nvm_unauthenticated", "Not signed in.");
  return user;
}

const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/* WooCommerce's US states, the store's base country. */
const US_STATES = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado",
  CT: "Connecticut", DE: "Delaware", DC: "District Of Columbia", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas",
  KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts",
  MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
  NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico",
  NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma",
  OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
  SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont",
  VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

const ROUTES = {
  "/signin"(body) {
    const email = String(body.email || "").trim().toLowerCase();
    if (!email || !body.password) throw fail(400, "nvm_bad_request", "Enter your email and password.");
    const user = db().users.find((u) => u.email === email);
    if (!user || !passwordMatches(user.password, body.password)) {
      throw fail(401, "nvm_bad_credentials", "Those details did not match an account.");
    }
    return issueSession(user, body.cart_token);
  },

  "/register"(body) {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!validEmail(email)) throw fail(400, "nvm_bad_email", "That email address is not valid.");
    if (password.length < 8) throw fail(400, "nvm_weak_password", "Use a password of at least 8 characters.");
    if (db().users.some((u) => u.email === email)) {
      throw fail(409, "nvm_email_taken", "An account already exists for that email.");
    }
    const user = {
      id: db().nextUserId++,
      email,
      first_name: String(body.first_name || "").slice(0, 80),
      last_name: String(body.last_name || "").slice(0, 80),
      password: hashPassword(password),
      marketing: body.marketing_consent === "1",
      billing: { email },
      shipping: {},
      created: new Date().toISOString(),
    };
    db().users.push(user);
    save();
    return issueSession(user, body.cart_token);
  },

  "/logout"(body) {
    const sessionToken = String(body.auth || "").split("|")[2];
    if (sessionToken) {
      delete db().sessions[sessionToken];
      save();
    }
    return { ok: true };
  },

  "/me"(body) {
    return { user: userPayload(requireUser(body)) };
  },

  "/me/orders"(body) {
    requireUser(body);
    return { orders: [], total: 0, pages: 0 };
  },

  "/me/order"(body) {
    requireUser(body);
    throw fail(404, "nvm_not_found", "No such order.");
  },

  "/me/addresses"(body) {
    const user = requireUser(body);
    return {
      billing: addressShape({ email: user.email, ...user.billing }, true),
      shipping: addressShape(user.shipping, false),
      countries: { US: "United States (US)" },
      billing_states: US_STATES,
      shipping_states: US_STATES,
    };
  },

  "/me/address"(body) {
    const user = requireUser(body);
    const type = body.type === "shipping" ? "shipping" : body.type === "billing" ? "billing" : null;
    if (!type) throw fail(400, "nvm_bad_request", "Unknown address type.");
    const fields = body.fields || {};
    const required = ["first_name", "last_name", "address_1", "city", "postcode", "country"];
    if (fields.country === "US") required.push("state");
    if (type === "billing") required.push("email");
    const missing = required.filter((key) => !String(fields[key] ?? "").trim());
    if (fields.email && !validEmail(String(fields.email))) missing.push("email");
    if (fields.country === "US" && fields.state && !US_STATES[fields.state]) missing.push("state");
    if (missing.length) {
      throw fail(400, "nvm_invalid_address", "Please check the highlighted address fields.", { fields: missing });
    }
    user[type] = addressShape(fields, type === "billing");
    save();
    return { ok: true, address: user[type] };
  },

  "/me/update"(body) {
    const user = requireUser(body);
    const email = String(body.email || "").trim().toLowerCase();
    if (email && email !== user.email) {
      if (!validEmail(email)) throw fail(400, "nvm_bad_email", "That email address is not valid.");
      if (!passwordMatches(user.password, body.current_password)) {
        throw fail(401, "nvm_bad_password", "That password is not correct.");
      }
      if (db().users.some((u) => u.email === email)) {
        throw fail(409, "nvm_email_taken", "An account already exists for that email.");
      }
      user.email = email;
    }
    if (body.first_name !== undefined) user.first_name = String(body.first_name).slice(0, 80);
    if (body.last_name !== undefined) user.last_name = String(body.last_name).slice(0, 80);
    save();
    return { ok: true, user: userPayload(user) };
  },

  "/me/password"(body) {
    const user = requireUser(body);
    if (!passwordMatches(user.password, body.current_password)) {
      throw fail(401, "nvm_bad_password", "That password is not correct.");
    }
    if (String(body.new_password || "").length < 8) {
      throw fail(400, "nvm_weak_password", "Use a password of at least 8 characters.");
    }
    user.password = hashPassword(body.new_password);
    // WordPress ends every other session when a password changes.
    for (const [key, session] of Object.entries(db().sessions)) {
      if (session.userId === user.id) delete db().sessions[key];
    }
    save();
    return issueSession(user);
  },

  "/lost-password"(body) {
    const email = String(body.email || "").trim().toLowerCase();
    if (!validEmail(email)) throw fail(400, "nvm_bad_email", "That email address is not valid.");
    const user = db().users.find((u) => u.email === email);
    if (user) {
      const key = newToken(18);
      db().resets[key] = { userId: user.id, expires: Date.now() + 3600 * 1000 };
      save();
      // No email is sent locally. The link is printed in the dev-server log.
      console.info(
        `[local bridge] Password reset for ${email}: /account/reset-password?key=${key}&id=${user.id}`,
      );
    }
    return { ok: true };
  },

  "/reset-password"(body) {
    const reset = db().resets[String(body.key || "")];
    if (!reset || reset.expires < Date.now() || String(reset.userId) !== String(body.id)) {
      throw fail(400, "nvm_bad_reset_key", "That reset link has expired.");
    }
    if (String(body.new_password || "").length < 8) {
      throw fail(400, "nvm_weak_password", "Use a password of at least 8 characters.");
    }
    const user = db().users.find((u) => u.id === reset.userId);
    user.password = hashPassword(body.new_password);
    delete db().resets[String(body.key)];
    for (const [key, session] of Object.entries(db().sessions)) {
      if (session.userId === user.id) delete db().sessions[key];
    }
    save();
    return { ok: true };
  },

  "/track-order"(body) {
    const number = String(body.order_number || "").replace(/^#/, "").trim();
    if (!/^\d{1,20}$/.test(number) || !validEmail(String(body.email || "").trim())) {
      throw fail(400, "nvm_bad_request", "Enter a valid order number and billing email.");
    }
    throw fail(404, "nvm_not_found", "Those details did not match an order.");
  },

  /* NVM 2.3.13 includes/contact-relay.php: same validation; locally the message
     is printed to the dev-server log instead of wp_mail() to support@. */
  "/contact"(body) {
    const TOPICS = ["An order", "A COA or result", "Bulk or custom", "Partnering", "Something else"];
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const message = String(body.message || "").trim();
    const valid =
      name && name.length <= 200 &&
      validEmail(email) &&
      TOPICS.includes(body.topic) &&
      String(body.reference || "").length <= 200 &&
      message && message.length <= 5000 &&
      /^[a-f0-9]{64}$/.test(String(body.id || ""));
    if (!valid) throw fail(400, "nvm_contact_invalid", "nvm_contact_invalid");
    console.info(
      `[local contact] Not emailed (no WordPress in this preview). Would go to support@peaklabpeptides.com:\n` +
        `Name: ${name}\nEmail: ${email}\nTopic: ${body.topic}\nOrder ID (if applicable): ${body.reference || ""}\nMessage: ${message}`
    );
    return { ok: true };
  },
};

/** Same contract as bridgeApi(): resolves with data, throws {status, code, message}. */
export async function localBridgeApi(pathname, body = {}) {
  const handler = ROUTES[pathname];
  if (!handler) {
    throw fail(503, "not_available_locally", "This needs WordPress, which isn't connected in the local preview.");
  }
  return handler(body);
}
