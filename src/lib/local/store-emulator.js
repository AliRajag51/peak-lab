import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { db, save, token as newToken } from "./db";

/*
 * Local stand-in for the WooCommerce Store API cart (/wp-json/wc/store/v1/cart*),
 * used only while no isolated test WordPress is configured (sessionBackend()).
 *
 * It answers in the Store API's own response shape, so /api/cart, normalizeCart
 * and the UI run exactly the code they will run against WooCommerce. What it
 * deliberately does NOT do is WooCommerce's job: no coupons, volume tiers,
 * membership pricing, shipping, tax, fees or gifts. Lines are the catalogue
 * snapshot's own price × quantity; every other figure is left to WooCommerce
 * and shown as "calculated at checkout".
 */

const SNAPSHOT = path.join(process.cwd(), "fixtures", "store-api", "catalog-snapshot.json");

let index = null;
function catalogue() {
  if (index) return index;
  const snapshot = JSON.parse(readFileSync(SNAPSHOT, "utf8"));
  const byId = new Map();
  const parents = new Map(snapshot.products.map((p) => [p.id, p]));
  for (const product of snapshot.products) byId.set(product.id, { ...product, parentProduct: null });
  for (const variation of snapshot.variations) {
    const parent = parents.get(variation.parent);
    if (parent) byId.set(variation.id, { ...variation, parentProduct: parent });
  }
  index = byId;
  return index;
}

function fail(status, code, message, token) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  error.upstreamMessage = message;
  error.token = token;
  return error;
}

function variationAttributes(entry) {
  if (!entry.parentProduct) return [];
  return String(entry.variation || "")
    .split(/,\s*/)
    .filter(Boolean)
    .map((pair) => {
      const [attribute, ...rest] = pair.split(":");
      return { attribute: attribute.trim(), value: rest.join(":").trim() };
    });
}

function itemShape(line) {
  const entry = catalogue().get(line.id);
  const parent = entry.parentProduct;
  const prices = entry.prices || parent?.prices || {};
  const unit = Number(prices.price) || 0;
  const images = entry.images?.length ? entry.images : parent?.images || entry.images || [];
  return {
    key: line.key,
    id: entry.id,
    type: parent ? "variation" : entry.type,
    quantity: line.quantity,
    name: parent ? parent.name : entry.name,
    sku: entry.sku || "",
    permalink: (parent || entry).permalink,
    images,
    variation: variationAttributes(entry),
    quantity_limits: { minimum: 1, maximum: 9999, multiple_of: 1, editable: true },
    prices: {
      price: String(unit),
      regular_price: String(Number(prices.regular_price) || unit),
      sale_price: String(unit),
      currency_code: prices.currency_code || "USD",
      currency_minor_unit: prices.currency_minor_unit ?? 2,
    },
    totals: {
      line_subtotal: String(unit * line.quantity),
      line_subtotal_tax: "0",
      line_total: String(unit * line.quantity),
      line_total_tax: "0",
      currency_code: prices.currency_code || "USD",
      currency_minor_unit: prices.currency_minor_unit ?? 2,
    },
  };
}

function cartShape(cart) {
  const items = (cart?.items || []).filter((line) => catalogue().has(line.id)).map(itemShape);
  const sum = items.reduce((total, item) => total + Number(item.totals.line_total), 0);
  return {
    items,
    items_count: items.reduce((total, item) => total + item.quantity, 0),
    coupons: [],
    fees: [],
    needs_shipping: items.length > 0,
    // Shipping and tax are WooCommerce's: unknown here, not zero.
    shipping_rates: [],
    totals: {
      total_items: String(sum),
      total_discount: "0",
      total_shipping: null,
      total_tax: "0",
      total_price: String(sum),
      currency_code: "USD",
      currency_minor_unit: 2,
    },
    extensions: { "peak-local": { preview: true } },
  };
}

function cartFor(token, { create = false } = {}) {
  const carts = db().carts;
  if (token && carts[token]) return { token, cart: carts[token] };
  if (token && !String(token).startsWith("local.")) {
    // A real WooCommerce token is meaningless here.
    throw fail(401, "woocommerce_rest_invalid_token", "Cart token is not valid.", null);
  }
  if (token && !create) throw fail(401, "woocommerce_rest_invalid_token", "Cart session expired.", null);
  if (!create) return { token: null, cart: null };
  const minted = `local.${newToken()}`;
  carts[minted] = { items: [], updated: Date.now() };
  return { token: minted, cart: carts[minted] };
}

/** Same signature and result shape as storeApi() for /cart* paths. */
export async function localStoreApi(pathname, { method = "GET", body = {}, token } = {}) {
  const route = `${method} ${pathname}`;

  if (route === "GET /cart") {
    // Like WooCommerce, a token-less cart read mints a session.
    const held = cartFor(token, { create: true });
    save();
    return { data: cartShape(held.cart), token: held.token };
  }

  const held = cartFor(token, { create: false });
  if (!held.cart) throw fail(401, "woocommerce_rest_missing_nonce", "Missing Cart-Token.", null);
  const { cart } = held;
  const answer = () => {
    cart.updated = Date.now();
    save();
    return { data: cartShape(cart), token: held.token };
  };

  if (route === "POST /cart/add-item") {
    const id = Number(body.id);
    const quantity = Math.max(1, Math.floor(Number(body.quantity) || 1));
    const entry = catalogue().get(id);
    if (!entry) throw fail(400, "woocommerce_rest_cart_invalid_product", "This product cannot be added to the cart.", held.token);
    if (entry.type === "variable") {
      throw fail(400, "woocommerce_rest_missing_variation_data", "Please choose product options.", held.token);
    }
    if (entry.is_purchasable === false || entry.is_in_stock === false) {
      const name = entry.parentProduct?.name || entry.name;
      throw fail(400, "woocommerce_rest_product_out_of_stock", `You cannot add “${name}” to the cart because the product is out of stock.`, held.token);
    }
    const existing = cart.items.find((line) => line.id === id);
    if (existing) existing.quantity += quantity;
    else cart.items.push({ key: newToken(12), id, quantity });
    return answer();
  }

  if (route === "POST /cart/update-item") {
    const line = cart.items.find((item) => item.key === body.key);
    if (!line) throw fail(409, "woocommerce_rest_cart_invalid_key", "Cart item no longer exists or is invalid.", held.token);
    line.quantity = Math.max(1, Math.floor(Number(body.quantity) || 1));
    return answer();
  }

  if (route === "POST /cart/remove-item") {
    const before = cart.items.length;
    cart.items = cart.items.filter((item) => item.key !== body.key);
    if (cart.items.length === before) {
      throw fail(409, "woocommerce_rest_cart_invalid_key", "Cart item no longer exists or is invalid.", held.token);
    }
    return answer();
  }

  if (route === "DELETE /cart/items") {
    cart.items = [];
    const result = answer();
    return { data: [], token: result.token };
  }

  if (route === "POST /cart/apply-coupon") {
    throw fail(
      400,
      "woocommerce_rest_cart_coupon_error",
      "Codes are checked by WooCommerce, which isn't connected in this local preview. Enter it at checkout.",
      held.token,
    );
  }

  if (route === "POST /cart/remove-coupon") {
    throw fail(400, "woocommerce_rest_cart_coupon_error", "No code is applied.", held.token);
  }

  throw fail(404, "rest_no_route", "No route was found matching the URL and request method.", held.token);
}

/** Token-less carts belong to a signed-in local account (see bridge emulator). */
export function localCartExists(token) {
  return !!(token && db().carts[token]);
}
