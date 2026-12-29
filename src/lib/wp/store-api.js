import "server-only";
import { assertAllowed } from "./production-guard";

/*
 * Server-side transport to the WooCommerce backend. Ported from Voltera's
 * src/lib/wp/store-api.js (same endpoints and rules) plus the production guard.
 *
 *  - storeApi   WooCommerce Store API (/wp-json/wc/store/v1). A Cart-Token
 *               identifies the cart. Cart routes reach production only with
 *               ALLOW_LIVE_SESSIONS=on (production-guard.js).
 *  - bridgeApi  NVM Headless Core 2.3.13 (/wp-json/nvm/v1). POST, server to
 *               server, X-NVM-Bridge-Key. Against production only the account
 *               routes the guard lists, and only with ALLOW_LIVE_SESSIONS=on.
 *
 * Nothing here reaches the browser: the backend URL, keys and cart token stay
 * on the server.
 */

// The WooCommerce store (the live https://peaklabpeptides.com). No default:
// without WOOCOMMERCE_URL the storefront shows "Store not connected".
export const WP_URL = (process.env.WOOCOMMERCE_URL || "").replace(/\/$/, "");
// Public catalogue data (products, COA page, pages) comes from the same store.
export const CATALOG_URL = WP_URL;

function base() {
  if (!WP_URL) {
    const error = new Error("WOOCOMMERCE_URL is not set.");
    error.status = 503;
    error.code = "store_not_connected";
    throw error;
  }
  return WP_URL;
}

const configuredTimeout = Number(process.env.WOOCOMMERCE_REQUEST_TIMEOUT_MS);
const READ_TIMEOUT_MS = Number.isFinite(configuredTimeout)
  ? Math.min(60_000, Math.max(5_000, configuredTimeout))
  : 20_000;
const WRITE_TIMEOUT_MS = Math.max(20_000, READ_TIMEOUT_MS);
const READ_RETRY_DELAY_MS = 500;
const USER_AGENT = "PeakLabStorefront/0.1 (+https://www.peaklabpeptides.com)";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function send(url, options, timeoutMs) {
  try {
    return await fetch(url, {
      ...options,
      headers: { "User-Agent": USER_AGENT, ...(options.headers || {}) },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (error?.name !== "TimeoutError") throw error;
    const timeout = new Error(`WooCommerce did not respond within ${Math.round(timeoutMs / 1000)} seconds.`);
    timeout.status = 503;
    timeout.code = "woocommerce_timeout";
    throw timeout;
  }
}

async function readErrorDetail(res) {
  try {
    const data = await res.json();
    return {
      code: typeof data?.code === "string" ? data.code : undefined,
      message: typeof data?.message === "string" ? data.message : undefined,
    };
  } catch {
    return {};
  }
}

/**
 * Call the Store API. Reads retry once on a network failure or 5xx; writes are
 * never replayed. Only token-less product reads may be cached.
 */
export async function storeApi(path, { method = "GET", body, token, newCart = false, revalidate, tags, retry = true } = {}) {
  const url = `${base()}/wp-json/wc/store/v1${path}`;
  assertAllowed(url, { kind: "store", method, token });

  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Cart-Token"] = token;
  // A first add: WordPress starts the cart in the same request (Storefront Skin, peak-lab-fast-checkout.php).
  else if (newCart) headers["X-PL-New-Cart"] = "1";

  const cacheable = /^\/products(?:[/?]|$)/.test(path) && method === "GET" && !token && revalidate !== undefined;
  const cachePolicy = cacheable
    ? { next: { revalidate, ...(tags?.length ? { tags } : {}) } }
    : { cache: "no-store" };

  const attempts = method === "GET" && retry ? 2 : 1;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    let res;
    try {
      res = await send(
        url,
        { method, headers, body: body === undefined ? undefined : JSON.stringify(body), ...cachePolicy },
        method === "GET" ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS,
      );
    } catch (error) {
      if (attempt + 1 < attempts && error.code !== "production_read_only") {
        await wait(READ_RETRY_DELAY_MS);
        continue;
      }
      throw error;
    }

    const nextToken = res.headers.get("cart-token") || token || null;

    if (!res.ok) {
      if (attempt + 1 < attempts && res.status >= 500) {
        await res.body?.cancel().catch(() => {});
        await wait(READ_RETRY_DELAY_MS);
        continue;
      }
      const detail =
        !cacheable && res.status >= 400 && res.status < 500
          ? await readErrorDetail(res)
          : (await res.body?.cancel().catch(() => {}), {});
      const error = new Error(`Store API error ${res.status}`);
      error.status = res.status;
      if (detail.code) error.code = detail.code;
      if (detail.message) error.upstreamMessage = detail.message;
      error.token = nextToken;
      throw error;
    }

    const data = await res.json().catch(() => null);
    if (data === null) {
      if (attempt + 1 < attempts) {
        await wait(READ_RETRY_DELAY_MS);
        continue;
      }
      const error = new Error("Store API returned an invalid response.");
      error.status = 502;
      throw error;
    }

    return {
      data,
      token: nextToken,
      totalPages: Number(res.headers.get("x-wp-totalpages")) || 1,
    };
  }

  throw new Error("Store API request did not complete.");
}

/**
 * Call NVM Headless Core. Every route is POST so credentials stay out of URLs.
 * `form: true` posts as a form, for /register whose hooks read $_POST.
 */
export async function bridgeApi(path, body = {}, timeoutMs = READ_TIMEOUT_MS, { form = false, namespace = "nvm/v1", kind = "bridge" } = {}) {
  const url = `${base()}/wp-json/${namespace}${path}`;
  assertAllowed(url, { kind, method: "POST", credentials: true });

  const key = process.env.NVM_BRIDGE_KEY;
  if (!key) {
    const error = new Error("NVM_BRIDGE_KEY is not set.");
    error.status = 503;
    error.code = "not_configured";
    throw error;
  }

  const res = await send(
    url,
    {
      method: "POST",
      headers: {
        "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json",
        "X-NVM-Bridge-Key": key,
      },
      body: form ? new URLSearchParams(body).toString() : JSON.stringify(body),
      cache: "no-store",
    },
    timeoutMs,
  );

  const data = await res.json().catch(() => null);
  if (data === null) {
    const error = new Error("Bridge returned an invalid response.");
    error.status = 502;
    throw error;
  }
  if (!res.ok) {
    const error = new Error(data?.message || `Bridge error ${res.status}`);
    error.status = res.status;
    if (typeof data?.code === "string") error.code = data.code;
    throw error;
  }
  return data;
}


/**
 * Peak Lab Headless Companion (integrations/wordpress/peak-lab-headless-companion), same key and session as
 * NVM Headless Core. Not installed in this phase: against production the guard refuses it until it is
 * (COMPANION_INSTALLED=on).
 */
export async function companionApi(path, body = {}) {
  return bridgeApi(path, body, READ_TIMEOUT_MS, { namespace: "peaklab/v1", kind: "companion" });
}

/** Bridge calls that only read (me, orders, addresses) may retry once. */
export async function bridgeReadApi(path, body = {}) {
  try {
    return await bridgeApi(path, body);
  } catch (error) {
    const transient = !error.status || error.status >= 500;
    if (!transient || error.code === "production_read_only") throw error;
    await wait(READ_RETRY_DELAY_MS);
    return bridgeApi(path, body);
  }
}

/**
 * Read a public WordPress page as an anonymous visitor (no cookies, no keys),
 * cached by Next for `revalidate` seconds. Against production the guard allows
 * only the pages it lists (the published COA library). Returns the HTML.
 */
export async function publicPage(path, { revalidate, tags } = {}) {
  const url = `${base()}${path}`;
  assertAllowed(url, { kind: "page", method: "GET" });
  const res = await send(
    url,
    { method: "GET", headers: { Accept: "text/html" }, next: { revalidate, ...(tags?.length ? { tags } : {}) } },
    READ_TIMEOUT_MS,
  );
  if (!res.ok) {
    const error = new Error(`WordPress answered ${res.status} for ${path}.`);
    error.status = res.status;
    error.code = "page_unavailable";
    throw error;
  }
  return res.text();
}

/**
 * One public catalogue read from CATALOG_URL: anonymous Store API GET of
 * /products..., never retried (a slow store is not asked twice), cached by Next
 * for `revalidate` seconds. Returns { data, totalPages, ms } so the caller can
 * tell a slow answer from a fast one.
 */
export async function catalogRead(path, { revalidate, tags, timeoutMs = 45_000 } = {}) {
  if (!/^\/products(?:[/?]|$)/.test(path)) throw new Error("catalogRead only reads /products");
  const url = `${base()}/wp-json/wc/store/v1${path}`;
  assertAllowed(url, { kind: "store", method: "GET" });
  const started = Date.now();
  const res = await send(
    url,
    { method: "GET", headers: { Accept: "application/json" }, next: { revalidate, ...(tags?.length ? { tags } : {}) } },
    timeoutMs,
  );
  const ms = Date.now() - started;
  if (!res.ok) {
    const error = new Error(`Store API answered ${res.status} for ${path.split("?")[0]}.`);
    error.status = res.status;
    error.code = "catalog_http_error";
    throw error;
  }
  return {
    data: await res.json(),
    totalPages: Number(res.headers.get("x-wp-totalpages")) || 1,
    total: Number.parseInt(res.headers.get("x-wp-total"), 10),
    ms,
  };
}

/** A public JSON endpoint on CATALOG_URL (guard: listed public paths only), cached by Next. */
export async function publicJson(path, { revalidate, tags, timeoutMs = 15_000 } = {}) {
  const url = `${base()}${path}`;
  assertAllowed(url, { kind: "page", method: "GET" });
  const res = await send(
    url,
    { method: "GET", headers: { Accept: "application/json" }, next: { revalidate, ...(tags?.length ? { tags } : {}) } },
    timeoutMs,
  );
  if (!res.ok) {
    const error = new Error(`WordPress answered ${res.status} for ${path}.`);
    error.status = res.status;
    error.code = "public_json_unavailable";
    throw error;
  }
  return res.json();
}
