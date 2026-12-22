import "server-only";
import { sessionBackend } from "./backend";
import { storeApi, bridgeApi, bridgeReadApi, companionApi } from "./store-api";

/*
 * Cart and account calls go to WooCommerce (Store API) and NVM Headless Core,
 * through the production guard, exactly as in Voltera. There is no local
 * stand-in: when the store is not connected (sessionBackend()), every call
 * fails with `store_not_connected` and the UI says so.
 */

export function commerceMode() {
  return sessionBackend().ok ? "woocommerce" : "offline";
}

function notConnected() {
  const error = new Error("The store is not connected.");
  error.status = 503;
  error.code = "store_not_connected";
  return error;
}

export async function cartApi(path, options) {
  if (!sessionBackend().ok) throw notConnected();
  return storeApi(path, options);
}

export async function accountApi(path, body = {}, options = {}) {
  if (!sessionBackend().ok) throw notConnected();
  return bridgeApi(path, body, undefined, options);
}

/** The signed-in customer's data from our companion plugin on WordPress (memberships). */
export async function companionAccountApi(path, body = {}) {
  if (!sessionBackend().ok) throw notConnected();
  return companionApi(path, body);
}

export async function accountReadApi(path, body = {}) {
  if (!sessionBackend().ok) throw notConnected();
  return bridgeReadApi(path, body);
}
