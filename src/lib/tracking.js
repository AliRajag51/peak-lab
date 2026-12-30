/*
 * The tracking peaklabpeptides.com runs, sent from the storefront in the same
 * shapes, to the same accounts (read from the live site, 22 Dec 2026; ported
 * from the StrikePoint storefront, which does the same for its store):
 *
 *  - Google Tag Manager GTM-PRTXSTGK, loaded through Stape's custom loader on
 *    bhs.peaklabpeptides.com (the "GTM Server Side" plugin), with the data layer
 *    GTM4WP fills (login_state, dataLayer_content, view_item_list, select_item,
 *    view_item, add_to_cart, remove_from_cart, view_cart). Its Google tag sends
 *    to GA4 G-6TR1KE48K4.
 *  - The Stape plugin's copies of those events, named with "_stape", carrying
 *    cart_state, and its ecomm_pagetype on every page.
 *  - Google Ads AW-17759277697 from Google for WooCommerce: its EU consent
 *    default, page_view and add_to_cart (send_to "GLA").
 *  - Meta pixel 1471222031536383 (Insert Headers and Footers): PageView.
 *  - X pixel rnh44 (the X Pixel plugin): page view, content view and add to cart.
 *  - Blotout EdgeTag on ftmzi.peaklabpeptides.com (PageView, ViewContent, the
 *    email of a new account).
 *  - Omnisend ($pageViewed, "viewed product"), and its sign-up popups after the
 *    age gate, as the WordPress gate script opens them.
 *  - Jetpack Stats (one view per page, with WordPress's id for it).
 *
 * Payment, begin_checkout and purchase happen on the WordPress checkout, where
 * the same plugins keep recording them. Every call here is a safe no-op when a
 * script is blocked or not loaded yet.
 *
 * Not copied: the obfuscated script live WordPress prints after the Google
 * Ads tag (the payment-page skimmer reported on 22 Dec 2026), WooCommerce
 * Analytics (Automattic's own store statistics, whose orders still come from
 * the WordPress checkout) and the WiserReview widget (a review display, not a
 * tag; the storefront shows the same reviews itself).
 *
 * Plain functions: the layout imports headScript() on the server; the rest
 * runs in the browser.
 */

export const GTM_ID = "GTM-PRTXSTGK";
export const GA4_ID = "G-6TR1KE48K4";
export const ADS_ID = "AW-17759277697";
export const META_PIXEL = "1471222031536383";
export const X_PIXEL = { id: "rnh44", contentView: "tw-rnh44-rnm2r", addToCart: "tw-rnh44-rnm2p" };
export const EDGETAG_URL = "https://ftmzi.peaklabpeptides.com";
export const OMNISEND_BRAND = "696fedfa2938b22c71a04787";
/** The WordPress gate script's Omnisend forms ("FT | POP UP FORM DESKTOP / MOBILE VERSION") and its timings. */
export const OMNISEND_FORMS = { desktop: "6ab3fa6f28eb3f82fd46abe1", mobile: "6ab3fa3b2814cc276a89fc49", mobileMax: 767, delay: 4000, snoozeDays: 14 };
/** Jetpack Stats, as WordPress prints them: blog id, time zone, and the posts of the front page and the cart. */
export const JETPACK = { blog: "250470448", tz: "-8", srv: "peaklabpeptides.com", j: "1:16.4", home: "59", cart: "10" };

/** Stape's custom loader for GTM-PRTXSTGK, as the GTM Server Side plugin prints it (first-party, bhs.peaklabpeptides.com). */
const STAPE_LOADER = `!function(){"use strict";function l(e){for(var t=e,r=0,n=document.cookie.split(";");r<n.length;r++){var o=n[r].split("=");if(o[0].trim()===t)return o[1]}}function s(e){return localStorage.getItem(e)}function u(e){return window[e]}function A(e,t){e=document.querySelector(e);return t?null==e?void 0:e.getAttribute(t):null==e?void 0:e.textContent}var e=window,t=document,r="script",n="dataLayer",o="https://bhs.peaklabpeptides.com",a="",i="21kjtzqookn",c="f1tu28ou=Bw9SKCU3WTo8Pzc8JT0%2FTBhWXUFAXBAEUxsKDhoWFQgeDh8bGB4RGUAIAAI%3D",g="cookie",v="_sbp",E="",d=!1;try{var d=!!g&&(m=navigator.userAgent,!!(m=new RegExp("Version/([0-9._]+)(.*Mobile)?.*Safari.*").exec(m)))&&16.4<=parseFloat(m[1]),f="stapeUserId"===g,I=d&&!f?function(e,t,r){void 0===t&&(t="");var n={cookie:l,localStorage:s,jsVariable:u,cssSelector:A},t=Array.isArray(t)?t:[t];if(e&&n[e])for(var o=n[e],a=0,i=t;a<i.length;a++){var c=i[a],c=r?o(c,r):o(c);if(c)return c}else console.warn("invalid uid source",e)}(g,v,E):void 0;d=d&&(!!I||f)}catch(e){console.error(e)}var m=e,g=(m[n]=m[n]||[],m[n].push({"gtm.start":(new Date).getTime(),event:"gtm.js"}),t.getElementsByTagName(r)[0]),v=I?"&bi="+encodeURIComponent(I):"",E=t.createElement(r),f=(d&&(i=8<i.length?i.replace(/([a-z]{8}$)/,"kp$1"):"kp"+i),!d&&a?a:o);E.async=!0,E.src=f+"/"+i+".js?"+c+v,null!=(e=g.parentNode)&&e.insertBefore(E,g)}();`;

/** Google for WooCommerce's developer id, GTM4WP's, and the regions where tracking starts denied. */
const GLA_DEV = "dOGY3NW";
const GTM4WP_DEV = "dNGJiYT";
const EU = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IS", "IE", "IT", "LV", "LI", "LT", "LU", "MT", "NL", "NO", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "GB", "CH"];

/**
 * Whether the client's tags load: "on" loads them; "dry" sets up the same queues
 * (dataLayer, gtag, fbq, twq, edgetag, omnisend, _stq) without loading any
 * script, so a test or development copy never sends to the client's accounts.
 * TRACKING=off|dry|on; development defaults to dry, a production build to on.
 */
export function trackingMode(env = process.env) {
  const set = String(env.TRACKING || "").toLowerCase();
  if (set === "on" || set === "dry") return set;
  if (set === "off") return "off";
  return env.NODE_ENV === "production" ? "on" : "dry";
}

/** <head>, in the order WordPress prints it: GTM4WP's settings, the X and Meta pixels, login state, GTM (Stape), Google for WooCommerce. */
export function headScript(mode) {
  if (mode === "off") return "";
  const live = mode === "on";
  return [
    `window.plTracking='${mode}';`,
    `window.dataLayer=window.dataLayer||[];(function(){dataLayer.push(arguments);})('set','developer_id.${GTM4WP_DEV}',true);`,
    // X pixel (x-pixel plugin): base code and config, which counts the page view
    `window.twq||(function(){var s=window.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);};s.version='1.1';s.queue=[];})();`,
    live ? `(function(){var s=document.createElement('script');s.async=true;s.src='https://static.ads-twitter.com/uwt.js';document.head.appendChild(s);})();` : "",
    `twq('config','${X_PIXEL.id}');`,
    // Meta pixel (Insert Headers and Footers)
    `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];${live ? "t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)" : ""}}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL}');fbq('track','PageView');`,
    // GTM4WP login state: wp_name is the storefront's readable signed-in cookie (none when signed out)
    `dataLayer.push({"login_state":document.cookie.split('; ').some(function(c){return c.indexOf('wp_name=')===0})?"logged-in":"logged-out"});`,
    live ? STAPE_LOADER : `dataLayer.push({"gtm.start":new Date().getTime(),event:"gtm.js"});`,
    // Google for WooCommerce
    `function gtag(){dataLayer.push(arguments);}window.gtag=gtag;`,
    `gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',region:${JSON.stringify(EU)},wait_for_update:500});`,
    `gtag('js',new Date());gtag('set','developer_id.${GLA_DEV}',true);gtag('config','${ADS_ID}',{groups:'GLA',send_page_view:false});`,
    live ? `(function(){var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${ADS_ID}';document.head.appendChild(s);})();` : "",
  ].join("");
}

/* ------------------------------------------------------------ the catalogue */

const bySize = new Map(); // WooCommerce id of a size (variation, or the product itself) -> { product, size }
const bySlug = new Map();

/**
 * Called with the storefront catalogue (src/data/products.js). A product sold in
 * sizes has a WooCommerce variation per size; a single-size product's size is
 * the product itself.
 */
export function setTrackCatalog(products) {
  bySize.clear();
  bySlug.clear();
  for (const product of products || []) {
    bySlug.set(product.slug || product.id, product);
    for (const size of product.sizes || []) bySize.set(size.variationId || product.wcId, { product, size });
  }
}

const sizeId = (product, size) => size.variationId || product.wcId;
const variable = (product) => (product.sizes || []).some((size) => size.variationId);
const round = (n) => Math.round((Number(n) || 0) * 100) / 100;
const fixed = (n) => round(n).toFixed(2);
const names = (product) => product.wcCategoryNames || [];
/** GTM4WP reports the product's main category; "All Products" holds everything, so it is skipped. */
const mainCategory = (product) => names(product).find((c) => c !== "All Products") ?? names(product)[0] ?? "";
// A size entered at $0 (not priced yet) is not the lowest price.
const lowest = (product) => {
  const priced = product.sizes.filter((size) => size.price > 0);
  return (priced.length ? priced : product.sizes).reduce((a, b) => (b.price < a.price ? b : a));
};
const absolute = (url) => (typeof window === "undefined" || /^https?:/.test(url) ? url : new URL(url, window.location.origin).href);

/** The WordPress file behind a storefront image (served through /_next/image). */
export function originalImage(src) {
  if (!src) return "";
  if (src.startsWith("/_next/image")) {
    try {
      return new URL(src, "https://www.peaklabpeptides.com").searchParams.get("url") || "";
    } catch {
      return "";
    }
  }
  return absolute(src);
}

/* ------------------------------------------------------------ queues */

function queue(name) {
  if (typeof window === "undefined") return null;
  window[name] = window[name] || [];
  return window[name];
}
const push = (entry) => queue("dataLayer")?.push(entry);
function call(name, ...args) {
  if (typeof window === "undefined") return;
  const fn = window[name];
  if (typeof fn === "function") fn(...args);
}
const omnisend = (entry) => queue("omnisend")?.push(entry);

/** GTM4WP: clear the last ecommerce object, then push the event. */
function gtm4wp(event, items, extra = {}) {
  if (!items.length) return;
  push({ ecommerce: null });
  push({ event, ecommerce: { currency: "USD", ...extra, items } });
}

/** GTM4WP's item for one size, as on the cart page and in add_to_cart. */
function gtm4wpItem(product, size, quantity) {
  const isVariation = variable(product);
  const item = {
    item_id: String(sizeId(product, size)),
    item_name: product.name,
    sku: size.sku || String(sizeId(product, size)),
    price: round(size.price),
    stocklevel: null,
    stockstatus: size.inStock ? "instock" : "outofstock",
    google_business_vertical: "retail",
  };
  if (isVariation) item.item_group_id = product.wcId;
  item.item_category = mainCategory(product);
  item.id = String(sizeId(product, size));
  if (isVariation) item.item_variant = size.size;
  if (quantity !== undefined) item.quantity = quantity;
  return item;
}

/** GTM4WP's item for a product in a list: the product, at its lowest price. */
function gtm4wpListItem(product, index) {
  return {
    item_id: String(product.wcId),
    item_name: product.name,
    sku: String(product.wcId),
    price: round(lowest(product).price),
    stocklevel: null,
    stockstatus: product.sizes.some((s) => s.inStock) ? "instock" : "outofstock",
    google_business_vertical: "retail",
    item_category: mainCategory(product),
    id: String(product.wcId),
    item_list_name: "General Product List",
    index,
    product_type: variable(product) ? "variable" : "simple",
    item_list_id: "general-product-list",
    item_brand: "",
  };
}

/* ------------------------------------------------------------ Stape */

/** The Stape plugin's item: a variation is named "Product - size". */
function stapeItem(product, size) {
  return {
    item_name: variable(product) ? `${product.name} - ${size.size}` : product.name,
    item_brand: "",
    item_id: String(sizeId(product, size)),
    item_sku: size.sku || "",
    price: fixed(size.price),
    imageUrl: originalImage(size.imageLarge || size.image),
    item_category: names(product)[0] ?? "",
  };
}

function cartId() {
  try {
    let id = localStorage.getItem("pl:stape-cart");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("pl:stape-cart", id);
    }
    return id;
  } catch {
    return "";
  }
}

/** The cart as the tags describe it, from the storefront's cart ({ items: [{ id, quantity, lineTotal }] }). */
export function cartState(cart) {
  if (!cart) return null;
  const lines = (cart.items || []).map((item) => ({ id: item.id, qty: item.quantity, total: item.lineTotal ?? 0 }));
  return { quantity: lines.reduce((n, l) => n + l.qty, 0), value: lines.reduce((n, l) => n + l.total, 0), lines };
}

function stapeCart(cart) {
  return {
    cart_id: cartId(),
    cart_quantity: cart.quantity,
    cart_value: fixed(cart.value),
    currency: "USD",
    lines: cart.lines.map((line) => {
      const found = bySize.get(line.id);
      const item = found ? stapeItem(found.product, found.size) : { item_name: "", item_sku: "" };
      return {
        item_variant: String(line.id),
        item_id: String(line.id),
        item_sku: item.item_sku,
        item_name: item.item_name,
        quantity: line.qty,
        line_total_price: fixed(line.total),
        price: fixed(line.qty ? line.total / line.qty : 0),
      };
    }),
  };
}

/** The page type the Stape plugin reports, from WordPress's body class. */
function pageType(path = typeof window === "undefined" ? "/" : window.location.pathname) {
  if (path === "/") return "home";
  if (path.startsWith("/product/")) return "product";
  if (path.startsWith("/shop")) return "category";
  if (path.startsWith("/cart")) return "basket";
  return "other";
}

function stape(event, ecommerce, extra = {}) {
  push({ ecommerce: null });
  push({ event: `${event}_stape`, ...extra, ecommerce: { currency: "USD", ...ecommerce }, user_data: [] });
}

/* ------------------------------------------------------------ page views */

async function sha256(text) {
  try {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text.trim().toLowerCase()));
    return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return "";
  }
}

/**
 * The signed-in customer as GTM4WP describes them, from the storefront's
 * /api/account/me answer ({ user, orders, addresses: { billing, shipping } },
 * addresses in WooCommerce's own fields). Null when signed out.
 */
export function signedIn(me) {
  if (!me?.user) return null;
  const u = me.user;
  return {
    first: u.first_name ?? u.firstName ?? u.first ?? "",
    last: u.last_name ?? u.lastName ?? u.last ?? "",
    email: u.email ?? "",
    orders: Number(me.orders_total ?? me.orders?.length ?? 0) || 0,
    spent: round((me.orders || []).reduce((sum, order) => sum + (Number(order.total) || 0), 0)),
    billing: me.addresses?.billing || {},
    shipping: me.addresses?.shipping || {},
  };
}

/** GTM4WP's dataLayer_content for the page, with the customer's details when signed in. */
export async function pageContent(user) {
  const b = user?.billing || {};
  const s = user?.shipping || {};
  const email = b.email || user?.email || "";
  return {
    customerTotalOrders: user?.orders ?? 0,
    customerTotalOrderValue: user?.spent ?? 0,
    customerFirstName: user?.first ?? "",
    customerLastName: user?.last ?? "",
    customerBillingFirstName: b.first_name ?? "",
    customerBillingLastName: b.last_name ?? "",
    customerBillingCompany: b.company ?? "",
    customerBillingAddress1: b.address_1 ?? "",
    customerBillingAddress2: b.address_2 ?? "",
    customerBillingCity: b.city ?? "",
    customerBillingState: b.state ?? "",
    customerBillingPostcode: b.postcode ?? "",
    customerBillingCountry: b.country ?? "",
    customerBillingEmail: email,
    customerBillingEmailHash: email ? await sha256(email) : "",
    customerBillingPhone: b.phone ?? "",
    customerShippingFirstName: s.first_name ?? "",
    customerShippingLastName: s.last_name ?? "",
    customerShippingCompany: s.company ?? "",
    customerShippingAddress1: s.address_1 ?? "",
    customerShippingAddress2: s.address_2 ?? "",
    customerShippingCity: s.city ?? "",
    customerShippingState: s.state ?? "",
    customerShippingPostcode: s.postcode ?? "",
    customerShippingCountry: s.country ?? "",
  };
}

/** Jetpack Stats: one view per page, with WordPress's post id for it (the front page, the cart, a product, else 0). */
function jetpackView(path) {
  const slug = path.startsWith("/product/") ? path.split("/")[2] : "";
  const post = path === "/" ? JETPACK.home : path === "/cart" ? JETPACK.cart : slug ? String(bySlug.get(slug)?.wcId ?? 0) : "0";
  queue("_stq")?.push(["view", { v: "ext", blog: JETPACK.blog, post, tz: JETPACK.tz, srv: JETPACK.srv, j: JETPACK.j }]);
}

let lastUrl = "";

/**
 * Every page. WordPress loads each page fresh, so the first view is counted by
 * the tags themselves (in <head>) and each later in-app page change is sent
 * here, the way each tag would see a new page load.
 */
export async function trackPage(path, user, first) {
  if (typeof window === "undefined") return;
  const referrer = lastUrl || document.referrer;
  lastUrl = window.location.href;
  if (!first) {
    // after the new page's title is in place: GA4 (GTM's Google tag) does not count history changes itself
    window.setTimeout(
      () => call("gtag", "event", "page_view", { send_to: GA4_ID, page_location: window.location.href, page_referrer: referrer, page_title: document.title }),
      300,
    );
    push({ login_state: user ? "logged-in" : "logged-out" });
  }
  push(await pageContent(user));
  if (!first) push({ event: "page_view", page_path: path });
  // the Stape plugin's page type, on every page
  push({ ecommerce: null });
  push({ ecomm_pagetype: pageType(path) });
  if (path !== "/cart") call("gtag", "event", "page_view", { send_to: "GLA", [`developer_id.${GLA_DEV}`]: true });
  jetpackView(path);
  if (!first) {
    call("fbq", "track", "PageView");
    call("twq", "config", X_PIXEL.id);
    call("edgetag", "tag", "PageView", {}, {}, { destination: EDGETAG_URL });
    omnisend(["track", "$pageViewed"]);
  }
}

/* ------------------------------------------------------------ lists */

/** view_item_list: GTM4WP ten products per event; the Stape copy on the shop page. */
export function trackList(slugs) {
  const products = slugs.map((s) => bySlug.get(s)).filter(Boolean);
  if (!products.length) return;
  const items = products.map((p, i) => gtm4wpListItem(p, i + 1));
  for (let i = 0; i < items.length; i += 10) gtm4wp("view_item_list", items.slice(i, i + 10));
  if (pageType() === "category") {
    stape(
      "view_item_list",
      {
        items: products.map((p, i) => ({
          ...stapeItem(p, lowest(p)),
          item_name: p.name,
          item_id: String(p.wcId),
          item_sku: "",
          item_list_name: "All Products",
          quantity: 1,
          index: i + 1,
        })),
      },
      { ecomm_pagetype: "category" },
    );
  }
}

/** select_item: a product opened from a list. */
export function trackSelect(slug, index) {
  const p = bySlug.get(slug);
  if (!p) return;
  gtm4wp("select_item", [gtm4wpListItem(p, index)]);
  const low = lowest(p);
  stape(
    "select_item",
    { value: fixed(low.price), items: [{ ...stapeItem(p, low), item_name: p.name, item_id: String(p.wcId), item_sku: "", quantity: 1, index }] },
    { ecomm_pagetype: pageType() },
  );
}

/* ------------------------------------------------------------ product page */

let lastView = null;

/**
 * A product page and each size chosen on it, once each. On the first view of
 * the page the Stape copy, Blotout's ViewContent and the X pixel describe the
 * product as WordPress prints it; a later size change sends the size.
 */
export function trackViewItem(id, cart) {
  if (typeof window === "undefined") return;
  // after the page's own view (sent once the page has changed), as WordPress prints them
  window.setTimeout(() => viewItem(id, cart), 0);
}

function viewItem(id, cart) {
  const found = bySize.get(id);
  if (!found) return;
  const path = window.location.pathname;
  if (lastView?.path === path && lastView.id === id) return;
  const first = lastView?.path !== path;
  lastView = { path, id };
  const { product, size } = found;
  gtm4wp("view_item", [gtm4wpItem(product, size, 1)], { value: round(size.price) });

  if (first) {
    const low = lowest(product);
    const parent = { ...stapeItem(product, low), item_name: product.name, item_id: String(product.wcId), item_sku: "", imageUrl: originalImage(product.sizes[0].imageLarge || product.sizes[0].image) };
    const state = cartState(cart);
    stape("view_item", { value: fixed(low.price), items: [parent] }, { ecomm_pagetype: "product", ...(state ? { cart_state: stapeCart(state) } : {}) });

    const content = {
      id: String(product.wcId),
      quantity: 1,
      item_price: round(size.price),
      title: product.name,
      category: names(product).join(", "),
      image: originalImage(size.imageLarge || size.image),
      url: absolute(product.url),
    };
    if (variable(product)) content.variantId = String(size.variationId);
    if (product.sku) content.sku = product.sku;
    call("edgetag", "tag", "ViewContent", { contents: [content], currency: "USD", value: round(size.price) }, {}, { destination: EDGETAG_URL });

    call("twq", "event", X_PIXEL.contentView, {
      value: round(low.price),
      currency: "USD",
      contents: [{ content_type: "product", content_id: String(product.wcId), content_name: product.name, content_price: round(low.price), num_items: 1, content_group_id: String(product.wcId) }],
    });
  } else if (variable(product)) {
    stape("view_item", { value: fixed(size.price), items: [{ ...stapeItem(product, size), item_variant: size.size }] }, { ecomm_pagetype: "product" });
  }

  omnisend([
    "track",
    "viewed product",
    {
      properties: {
        product: {
          id: String(product.wcId),
          currency: "USD",
          price: Math.round(size.price * 100),
          oldPrice: size.was ? Math.round(size.was * 100) : null,
          title: product.name,
          description: "",
          imageUrl: originalImage(size.imageLarge || size.image),
          url: absolute(product.url),
          status: size.inStock ? "inStock" : "outOfStock",
          categories: names(product).map((c) => ({ id: c, title: c })),
          variantId: variable(product) ? String(size.variationId) : "",
        },
      },
    },
  ]);
}

/* ------------------------------------------------------------ cart */

/** Added to the cart: GTM4WP, the Stape copy with the cart after the change, Google Ads and the X pixel. */
export function trackAddToCart(id, quantity, cart) {
  const found = bySize.get(id);
  if (!found || !(quantity >= 1)) return;
  const { product, size } = found;
  const value = round(size.price * quantity);
  gtm4wp("add_to_cart", [gtm4wpItem(product, size, quantity)], { value });

  const state = cartState(cart);
  push({ ecommerce: null });
  push({
    event: "add_to_cart_stape",
    ecomm_pagetype: pageType(),
    ecommerce: { currency: "USD", value: value.toFixed(2), items: [{ ...stapeItem(product, size), index: 1, quantity }] },
    user_data: [],
    ...(state ? { cart_state: stapeCart(state) } : {}),
  });

  // Google for WooCommerce: a size has no entry in its product list, so only its id goes.
  const gla = { id: `gla_${id}`, quantity, google_business_vertical: "retail" };
  if (!variable(product)) Object.assign(gla, { name: product.name, price: round(size.price) });
  call("gtag", "event", "add_to_cart", { send_to: "GLA", ecomm_pagetype: "cart", event_category: "ecommerce", items: [gla], [`developer_id.${GLA_DEV}`]: true });

  call("twq", "event", X_PIXEL.addToCart, {
    value,
    currency: "USD",
    contents: [{ content_type: "product", content_id: String(id), content_name: product.name, content_price: round(size.price), num_items: quantity, content_group_id: String(product.wcId) }],
  });
}

/**
 * The event the GA4 and Google Ads add-to-cart tags in the container wait for.
 * On WordPress a script in the container makes it when the WooCommerce product
 * form is submitted; the storefront has no such form, so it is sent here, in the
 * same shape. Only for an add, as there: not when a quantity is raised in the cart.
 */
export function trackAddToCartFull(id, quantity) {
  const found = bySize.get(id);
  if (!found || !(quantity >= 1)) return;
  const { item_id, item_name, item_category, item_variant, sku, price } = gtm4wpItem(found.product, found.size);
  const item = { item_id, item_name, item_category, item_variant, sku, price, quantity };
  for (const key of Object.keys(item)) if (item[key] === undefined || item[key] === "") delete item[key];
  push({ ecommerce: null });
  push({ event: "add_to_cart_full", ecommerce: { currency: "USD", value: round(price * quantity), items: [item] } });
}

/** Removed from the cart, or its quantity lowered. */
export function trackRemoveFromCart(id, quantity, cart) {
  const found = bySize.get(id);
  if (!found || !(quantity >= 1)) return;
  const { product, size } = found;
  const value = round(size.price * quantity);
  gtm4wp("remove_from_cart", [gtm4wpItem(product, size, quantity)], { value });
  const state = cartState(cart);
  push({ ecommerce: null });
  push({
    event: "remove_from_cart_stape",
    ecommerce: { currency: "USD", value, items: [{ ...stapeItem(product, size), index: 1, quantity }] },
    user_data: [],
    ...(state ? { cart_state: stapeCart(state) } : {}),
  });
}

/** The cart page, with what is in it. */
export function trackViewCart(cart) {
  const state = cartState(cart);
  const lines = (state?.lines || []).map((line) => ({ line, found: bySize.get(line.id) })).filter((x) => x.found);
  // Google for WooCommerce's cart page view, even when the cart is empty
  call("gtag", "event", "page_view", {
    send_to: "GLA",
    [`developer_id.${GLA_DEV}`]: true,
    ecomm_pagetype: "cart",
    value: round(state?.value || 0),
    items: lines.map(({ line }) => ({ id: `gla_${line.id}`, quantity: line.qty, google_business_vertical: "retail" })),
  });
  if (!lines.length) return;
  gtm4wp("view_cart", lines.map(({ line, found }) => gtm4wpItem(found.product, found.size, line.qty)), { value: round(state.value) });
  push({ ecommerce: null });
  push({
    event: "view_cart_stape",
    ecomm_pagetype: "basket",
    cart_quantity: state.quantity,
    cart_total: fixed(state.value),
    ecommerce: {
      currency: "USD",
      value: fixed(state.value),
      items: lines.map(({ line, found }, i) => ({
        ...stapeItem(found.product, found.size),
        ...(variable(found.product) ? { item_variant: found.size.size } : {}),
        quantity: line.qty,
        index: i + 1,
      })),
    },
    cart_state: stapeCart(state),
    user_data: [],
  });
}

/* ------------------------------------------------------------ accounts and Omnisend */

/** Blotout's register tag: the new account's email, sent when the form is submitted. */
export function trackRegister(email) {
  if (email) call("edgetag", "data", { email }, {}, { destination: EDGETAG_URL });
}

function cookie(name) {
  const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return m ? m[1] : null;
}
function setCookie(name, value, days) {
  const host = location.hostname.replace(/^www\./i, "");
  const domain = host.includes(".") && !/^[\d.]+$/.test(host) ? `; domain=.${host}` : "";
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${value}; expires=${new Date(Date.now() + days * 864e5).toUTCString()}; path=/${domain}; SameSite=Lax${secure}`;
}

/**
 * The WordPress gate script's Omnisend sign-up form, once the age gate is
 * passed: 4 seconds later, the desktop or mobile form, not again for 14 days
 * after it is shown or closed, never after the visitor subscribed.
 */
export function maybeShowSignup() {
  if (typeof window === "undefined") return () => {};
  const mobile = window.matchMedia(`(max-width: ${OMNISEND_FORMS.mobileMax}px)`).matches;
  const formId = mobile ? OMNISEND_FORMS.mobile : OMNISEND_FORMS.desktop;
  if (!formId || cookie("pl_signup_done") || cookie("pl_signup_seen")) return () => {};
  const timer = window.setTimeout(() => {
    setCookie("pl_signup_seen", "1", OMNISEND_FORMS.snoozeDays);
    omnisend(["openForm", formId]);
  }, OMNISEND_FORMS.delay);
  return () => window.clearTimeout(timer);
}

/** Records what the visitor does with either sign-up form, as the WordPress gate script does. */
export function watchSignupForms() {
  if (typeof window === "undefined") return () => {};
  const onForm = (event) => {
    const detail = event.detail || {};
    const type = detail.type || detail.eventName;
    const id = detail.form && detail.form.id;
    if (!id || (id !== OMNISEND_FORMS.desktop && id !== OMNISEND_FORMS.mobile)) return;
    if (type === "submit") setCookie("pl_signup_done", "1", 365);
    if (type === "close") setCookie("pl_signup_seen", "1", OMNISEND_FORMS.snoozeDays);
  };
  window.addEventListener("omnisendForms", onForm);
  return () => window.removeEventListener("omnisendForms", onForm);
}
