import "server-only";
import { sessionBackend } from "./backend";
import { storeApi, bridgeApi, bridgeReadApi } from "./store-api";
import { localStoreApi } from "../local/store-emulator";
import { localBridgeApi } from "../local/bridge-emulator";

/*
 * Where cart and account calls go.
 *
 *   woocommerce  An isolated test WordPress is configured (sessionBackend()):
 *                the real Store API and NVM Headless Core, through the
 *                production guard like every other call.
 *   local        Otherwise: the local emulators in src/lib/local, which answer
 *                in the same shapes. The live site is never used for carts or
 *                accounts in this phase (owner directive, CLAUDE.md §6.0).
 */

export function commerceMode() {
  return sessionBackend().ok ? "woocommerce" : "local";
}

export function cartApi(path, options) {
  return commerceMode() === "woocommerce" ? storeApi(path, options) : localStoreApi(path, options);
}

export function accountApi(path, body = {}, options = {}) {
  return commerceMode() === "woocommerce"
    ? bridgeApi(path, body, undefined, options)
    : localBridgeApi(path, body);
}

export function accountReadApi(path, body = {}) {
  return commerceMode() === "woocommerce" ? bridgeReadApi(path, body) : localBridgeApi(path, body);
}
