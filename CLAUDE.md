# Peak Lab Peptides — Headless Storefront

Read this file at the start of every session. These rules are **mandatory** and override convenience.
The live store and its uninterrupted WooCommerce order flow always come before development progress.

---

## 1. Projects and roles

| Role | Location |
|---|---|
| This project (Peak Lab headless frontend) | `D:\custom headless projects\peak-lab` |
| Technical + UI/UX reference (**read-only, never modify**) | `D:\custom headless projects\voltera` |
| Live WordPress / WooCommerce backend | https://peaklabpeptides.com/ |
| MCP connection to the backend (read-only use) | Claude Code server `novamira-peaklabpeptides` (local scope) |

- Voltera is the reference for architecture, integration patterns and UI/UX structure.
- Peak Lab's WordPress/WooCommerce is the **authoritative source** for products, prices, stock, COAs,
  customers, orders, business rules and branding content.
- Reuse Voltera's proven patterns instead of rebuilding from scratch, but **never** copy Voltera's
  product data, COA documents, discounts, BOGO/kit/Daily Drop/Christmas promotions, shipping
  policies, tracking IDs, brand text, or domain names (`volterasciences.com`).

## 2. Target architecture

- **Frontend:** custom Next.js (App Router) application, same structure as Voltera.
- **Backend:** WordPress + WooCommerce at `peaklabpeptides.com`.
- **Frontend domain (at cutover):** `www.peaklabpeptides.com`.
- **Checkout:** native WooCommerce checkout. **Thank-you page:** native WooCommerce.
- **Payments:** the existing WordPress payment gateways, untouched.
- **SEO migration:** planned one-to-one 301 redirects (Voltera pattern: `src/old-links.js` feeding
  `next.config.js` `redirects()`). Never activated without explicit approval.
- Preserve the existing WooCommerce order lifecycle end to end.

## 3. Current state of this repo (updated 2026-12-21)

> **2026-12-21 — connected to the LIVE store (owner decision, see §6.0a).** This replaces the
> snapshot/fixture/test-WordPress setup described further down in this section, wherever they conflict:
> - Data: `WOOCOMMERCE_URL=https://peaklabpeptides.com` only. Catalogue (Store API, server-side, 1 h),
>   COAs (live `/certificate-of-analysis/` page, 1 h), shipping rule, page text, WiserReview totals.
>   **No** snapshot/design fallback: without a successful live read → "Store not connected" (no products,
>   no prices). Deleted: `fixtures/store-api`, `fixtures/coa`, `src/data/local-catalog.js`,
>   `src/data/catalog.js`, `src/lib/local/*` emulators, `tests/wordpress`, `scripts/test-wordpress.mjs`,
>   `CATALOG_SOURCE`/`COA_SOURCE`/`CATALOG_URL`. Design artwork/labels only: `src/data/presentation.js`.
> - Accounts + cart: `ALLOW_LIVE_SESSIONS=on` lets the guard (`src/lib/wp/production-guard.js`) send the
>   Store API cart routes and the NVM routes signin, register, logout, lost-password, reset-password, me,
>   me/update, me/orders, me/order, me/addresses, me/address, me/password, track-order to production.
>   Never: Store API /checkout or /batch, NVM handoff-code/confirm-handoff/redeem-code/redeem-auth/contact.
> - Checkout: button reads "Checkout opens at go-live" (`checkoutHandoffAvailable()` false for production);
>   the NVM handoff needs NVM's Frontend URL / `NVM_BRIDGE_DEV_ORIGINS` on WordPress — not changed.
> - Design-only numbers removed: volume tiers, $450/$800 rewards, same-order member discount, member price
>   table/example, sample affiliate dashboard (affiliate links go to AffiliatePress pages on WordPress),
>   rewards sample balance. Order summary shows WooCommerce's items, coupons, fees (Route) and total.
> - **2026-12-21, later — owner decision: the client's offers are back on the storefront** (this overrides
>   "design-only numbers removed" above for these items; do not remove them again without asking): volume
>   tiers 3 = 15%, 5 = 1 free, 10+ = 40% (`src/data/pricing.js`), rewards $200 / $450 BAC / $800 next-day
>   (`src/data/rewards.js`) and 20% off the order a membership is bought in (`src/useCartLines.js`).
>   The volume tiers and rewards are display-only: WooCommerce has none of them, so **set them up in WooCommerce (needs approval)
>   before the checkout button is opened**, or customers will be charged more than the cart shows.
> - **2026-12-22 — the 20% member discount is NOT display-only: WordPress already charges it** (Woodmart
>   `functions.php`, `plp_*` functions: active members on every order, and any cart holding a membership; stacks
>   on sale prices and coupons). `/api/cart` lines arrive with it taken off, so `src/data/member.js` works
>   back to the list price and shows it on its own row; never take 20% off again. Member price line on
>   product pages, savings table and price example are back (`tests/member.test.mjs`). Open: R13 in
>   `docs/production-requirements.md` (a signed-in member's cart shows full prices until checkout).
> - Vercel: `vercel.json` pins `framework: nextjs` (the project was detected as Vite from `main`). Env vars
>   to set there: `WOOCOMMERCE_URL`, `NVM_BRIDGE_KEY`, `ALLOW_LIVE_SESSIONS=on` (+ optional `SITE_URL`).


**Stack:** Next.js 15 App Router (Turbopack dev, `.next-dev` dist), React 19, Tailwind 4 via
`@tailwindcss/postcss`, plain JS/JSX, `@/` → `src/`. `npm run dev` → http://localhost:3000
(port 3000 = NVM Headless Core's dev origin for isolated tests). `npm test` (node:test), `npm run build`.
Vite was removed on 2026-12-20 (index.html, main.jsx, vite.config.js, vercel.json).

**Migration step 1 (done):** `src/app/[[...slug]]/page.jsx` loads the catalogue on the server and
renders the UI on the server, then in the browser (`src/app/Storefront.jsx` → `src/ClientApp.jsx` → `src/App.jsx`
with its own router `src/router.js`). UI screens live in `src/screens/` (renamed from `src/pages/`,
which Next.js reserves for the Pages Router — never recreate `src/pages/`).

**Data flow (catalogue):**
- `src/lib/wp/catalog.js` (server) → `CATALOG_SOURCE` = `snapshot` (default; reads
  `fixtures/store-api/catalog-snapshot.json`, zero production traffic) | `live` (public Store API GETs,
  sequential, trimmed `_fields`, cached `CATALOG_REVALIDATE`=3600s, falls back to snapshot) | `design`.
- `src/lib/catalog/map.js` (pure) maps Store API → UI shape. WooCommerce authoritative for names,
  sizes/variations, SKUs, prices/sale, stock, images, categories. Local design data
  (`src/data/local-catalog.js`, formerly products.js) adds presentation only (vial cut-outs, kit
  renders, class labels) via `src/data/merchandising.js` `LOCAL_ALIASES` + name matching.
- `src/data/products.js` is now a **store**: same exports as before (`products`, `bestsellers`,
  `findProduct`, …) as ES live bindings, installed by `setCatalog()` before the UI modules load.
  Featured lists (bestsellers, hero, kits) are local merchandising config by WooCommerce slug.
- Product URLs: storefront `/product/<wc-slug>` (NVM default contract); WordPress uses
  `/products/<slug>/` (301 map later). Old design ids still resolve via `findProduct` (legacy map).
- UI categories: membership, sprays, kits (WC "bulk-peptide-kits"; new "Bulk kits" shop tab), glps,
  blends, supplies, peptides; extra WC categories go in `also`.

**COA:** `src/lib/coa/batches.js` mirrors the production plugin's rules (longest SKU-prefix compound,
excluded SKUs, active batch). Records are Peak Lab's REAL published COAs: `fixtures/coa/live-coa-library.json`
= read-only snapshot of https://peaklabpeptides.com/certificate-of-analysis/ (each card's `data-report`:
48 current batches + 4 earlier ones, documents stay in WP uploads; one public GET, 2026-12-20; live page
has a typo GTT-202701-001 → the card shows GTT-202607-001, used). `src/data/certificates.js` builds the
store from it plus LAB_DETAILS (sample, lab code, received, MW, content, identity) per batch.
`/coa`, `/coa/<id>` and the product-page "Verified test results" keep the **client-approved UI**; only
their data is real (certificate images via `mediaUrl()`). `src/lib/coa/source.js` can switch
to the prepared companion (`COA_SOURCE=companion`, isolated test WP only). `GET /api/coa`.

**Rewards:** `src/lib/rewards/source.js` — fixture sample (default) or companion
(`REWARDS_SOURCE=companion`, isolated only). Not yet shown in the account UI.

**Server transport:** `src/lib/wp/store-api.js` (`storeApi`, `bridgeApi`, `bridgeReadApi`,
`companionApi`), every call checked by `src/lib/wp/production-guard.js`: against
peaklabpeptides.com only anonymous `GET /wc/store/v1/products…` is allowed; cart, bridge and companion
calls throw `production_read_only`. No env switch lifts this (tests: `tests/production-guard.test.mjs`).

**Ported from Voltera (2026-12-20):** `src/lib/wp/session.js`, `checkout-handoff.js`,
`rate-limit.js`, `same-origin.js`, `safe-path.js` (tightened to NVM 2.3.4 parity), and the checkout
handoff routes (§6.1). Inactive until an isolated test WordPress is configured.

**Cart + account (2026-12-20, Voltera port):** `src/lib/wp/commerce.js` picks the transport —
`woocommerce` (real Store API + NVM bridge, only when `sessionBackend()` = isolated test WP) or `local`
(emulators `src/lib/local/store-emulator.js` + `bridge-emulator.js`, same response shapes as Store API
and NVM 2.3.13 handlers; state in git-ignored `.local/commerce.json`; no seeded customers, no orders).
Routes: `/api/cart` (add|update|remove|apply-coupon|remove-coupon|clear), `/api/account/[action]`
(GET me|order|rewards; POST login|register|logout|forgot|reset|password|details|address-save),
`/api/track-order`. `src/lib/wp/cart.js` `normalizeCart` (units only). `src/SiteContext.jsx` mirrors the
server cart (`add(id,size,qty)` maps to WC variation/product id). The **approved** drawer, cart page and
`OrderSummary` are unchanged; `src/useCartLines.js` feeds them in their old shape from WooCommerce's cart
(line total = WC `line_total`, `full` = WC unit price × qty, gift = a $0 WC line, memberSaved = 0). The
approved UI's own rules (free-shipping meter, "Add N more for X% off", member upsell) are still design
copy, not WC data (R5). Local emulator prices lines at snapshot price × qty and refuses coupons.
The **approved** account screens (`src/screens/AccountPages.jsx`) and `TrackPage` are wired to the APIs
with the same markup (first/last ↔ first_name/last_name, line1/zip ↔ address_1/postcode; State field =
2-letter code, country kept from WC or US). Only additions: status lines under sign-in/register/address
forms, a toast variant for cart errors. Local password-reset links are printed in the dev-server log.
**Backend batch 2 (2026-12-20, no UI change):**
- Return-from-WordPress sign-in: `/api/auth/begin` + `/api/auth/callback` (`src/lib/wp/auth-return.js`,
  NVM `/redeem-auth`). WordPress address comes from `sessionBackend()` only (never production); without a
  test WP, begin → `/account?error=auth_return_unavailable_locally`, callback → `auth_return_failed`.
- Contact + Wholesale forms: `PreviewForm kind="contact|wholesale"` → `/api/contact` → NVM
  `POST /nvm/v1/contact` (contact-relay.php: wp_mail to fixed support@, topics "Something else" /
  "Bulk or custom", 64-hex id de-dup). Local emulator validates the same and prints to the dev log.
- Campaign attribution: `src/middleware.js` + `src/lib/attribution.js` → `pl_attr` cookie (first/last
  non-direct source, GPC respected, never redirects). WordPress reader prepared, not installed:
  `integrations/wordpress/peak-lab-attribution-bridge.php` (R7). Affiliate cookie / shop gate NOT ported.
- Verify page "lookup by order" → `/api/track-order` (NVM confirms order + billing email), items matched
  to products by name → their COAs. `src/orders.js` (browser preview orders) deleted.
- SEO without UI change: `src/lib/seo.js` → per-path `generateMetadata` (title, description, canonical,
  OG; noindex for account/cart), Product + Breadcrumb JSON-LD on product pages, `app/sitemap.js`,
  `app/robots.js` (disallow all unless `SITE_URL=https://www.peaklabpeptides.com`). Every page is
  server rendered (24 Dec 2026): nothing may read `window`, `location`, storage or the clock while rendering,
  use `useSearch()` / `useHydrated()` (`src/router.js`) or an effect, and no file may compute from the catalogue
  when it loads. `src/lib/first-paint.js` (age gate without a flash, buttons pressed before React starts).
- 301 map `src/old-links.js` (WP `/products/<slug>/`, categories, My Account, pages) served only with
  `OLD_LINKS=on` (cutover, approval). NVM default path aliases (/contact-us, /privacy-policy,
  /terms-and-conditions, /shipping-returns-policy) always on, 307, inside this app only.
**Product images** go through Next's optimizer (`mediaUrl()` in `src/lib/catalog/map.js`,
`/_next/image`, 30-day `minimumCacheTTL`) so browsers never hotlink peaklabpeptides.com.
Still design-only: volume-tier prices on product page / QuickView / BulkSavings and the rewards meter
thresholds (R5), affiliate area, `/api/auth/begin|callback` (return-from-WP sign-in, not ported yet),
VerifyPage order lookup (`src/orders.js` preview helper).

`reference/index.original.html` is the original single-file design.

## 4. Voltera reference — what it does (inspected 2026-12-20)

Stack: Next.js 15 (App Router, Turbopack dev, `.next-dev` dist for dev), React 19, Tailwind 4,
`@t3-oss/env-nextjs` + zod env validation (`src/env.js`), plain JS/JSX with `@/` alias.

### 4.1 Environment variables (all server-only, never `NEXT_PUBLIC_`)
- `WOOCOMMERCE_URL` — backend origin.
- `NVM_BRIDGE_KEY` (≥32 chars) — shared secret for NVM Headless Core; also the HMAC key for cart
  ownership / checkout return bindings.
- `WC_CONSUMER_KEY` / `WC_CONSUMER_SECRET` — **read-only** WooCommerce REST v3 key.
- `CATALOG_REVALIDATE` (default 300s), optional `WOOCOMMERCE_REQUEST_TIMEOUT_MS` (default 15s).
- `SKIP_ENV_VALIDATION` for builds without secrets.

### 4.2 Backend transport — `src/lib/wp/store-api.js` (server-only)
- `storeApi()` → WooCommerce Store API `/wp-json/wc/store/v1` with `Cart-Token` header (no nonce).
  Only token-less public `GET /products…` may be cached (`next.revalidate` + tags); everything else
  is `no-store`. GET retried once on network/5xx; **writes are never replayed**. A cart GET without a
  token mints a WC session, so callers pass `retry: false`.
- `bridgeApi()` / `bridgeReadApi()` → NVM Headless Core `/wp-json/nvm/v1/*`, always POST,
  `X-NVM-Bridge-Key` header, server-to-server only. `/register` is posted as a form.
- `wcRest()` → WooCommerce REST v3, GET only, read-only key, cached via `revalidate`.
- Custom `User-Agent`, `AbortSignal.timeout`, structured errors (`status`, `code`).

### 4.3 Catalogue — `src/lib/wp/catalog.js`
- `getCatalog()`: `/wc/v3/products?status=publish` + **all** `/wc/v3/variations` in paged bulk calls
  (100/page, not per-product), plus public Store API product IDs to mark `membersOnly`.
- Cached with `CATALOG_TAG` and `CATALOG_REVALIDATE`; loaded once in the root layout and passed to
  client components via `CatalogContext`. `/api/catalog` serves it with `private, max-age=60`.
- Maps to a storefront shape: variants (strength labels normalised: `10MG`→`10mg`), price /
  compareAt, stock fields, categories → form, images, COA records. Never invents values.
- `next.config.js`: `staticGenerationMaxConcurrency: 2`, `cpus: 2`, image `remotePatterns` for
  the backend's `/wp-content/uploads/**` (spares the backend during builds).

### 4.4 COA — COA Manager plugin
- Read from product/variation meta `_coa_pdfs` (array of `{entry_id, batch, purity, test_date, lab,
  labeled, actual, url, latest}`), via the REST v3 key in the same catalogue calls.
- Normalised to `{ id, lot, purity, testDate, laboratory, labeled, actual, pdfUrl, latest }`, latest
  first then by date. One COA library row per variant (`src/components/coa/CoALibrary.jsx`, `/coa`
  with `?q=` search, `BatchSearch.jsx`), shown on product pages too.
- **For Peak Lab: verify which COA plugin/meta keys exist before mapping** (read-only check).

### 4.5 Sessions and auth — `src/lib/wp/session.js`, `app/api/account/[action]`, `app/api/auth/*`
- Cookies (all httpOnly except `wp_name`, `sameSite=lax`, `secure` in prod):
  `wc_cart_token` (48h), `wc_cart_owner` (HMAC binding cart → account/guest),
  `wc_cart_revision`, `wp_auth` (WordPress session minted by the bridge, ≤14d), `wp_name` (display).
- WordPress performs every check (`wp_authenticate`, lockouts, reset keys). Bridge routes:
  `/signin`, `/register`, `/logout`, `/lost-password`, `/reset-password`, `/me`, `/me/orders`,
  `/me/addresses`, `/me/address`, `/me/update`, `/me/password`.
- `resolveSession()` re-validates with `/me`; distinguishes `guest` vs `unavailable`.
- Return-from-WordPress sign-in: `/api/auth/begin` (sets state cookie) → WP → `/api/auth/callback`
  redeems single-use code via `/redeem-auth`.
- Wordfence 2FA probe for staff only (`two-factor.js`); admin check via REST (`admin.js`).
- `middleware.js`: shop-access gate (redirects signed-out visitors on protected routes),
  AffiliateWP `?ref=` / `/ref/<id>` cookie, campaign attribution cookie. **Gate and affiliate rules
  are Voltera business rules — confirm Peak Lab's actual rules before reusing.**

### 4.6 Cart — `app/api/cart/route.js`, `src/lib/wp/cart.js`, `src/context/CartContext.jsx`
- Browser talks only to `/api/cart`; token stays in httpOnly cookie.
  `GET` → cart; `POST {action: add|update|remove|apply-coupon|remove-coupon|clear|kit}`.
- Writes are same-origin checked (`same-origin.js`) and rate-limited (`rate-limit.js`, in-process).
- `normalizeCart()` only converts Store API minor units → major; **all** totals, discounts, fees,
  shipping, tax come from WooCommerce. Context mirrors server state with pending/removing flags.
- Cart drawer, cart page, line items, suggestions, free-shipping progress, checkout button in
  `src/components/cart/*`.

### 4.7 Checkout handoff (v2) — `app/api/checkout`, `app/api/checkout-confirm`, `app/api/cart/adopt`
1. `/checkout` → requires `wp_auth` + cart token → bridge `/handoff-code` with cart token, auth,
   hashed state, HMAC cart-return binding → redirect to WooCommerce (origin verified).
2. WP bounces to `/api/checkout-confirm?intent=` + state cookie → bridge `/confirm-handoff` →
   final native checkout URL.
3. Return leg `/api/cart/adopt?code=` → bridge `/redeem-code` → adopt WC's cart token only if the
   binding proves it is this browser's basket; empty cart after a completed order.
- WordPress side lives in `integrations/wordpress/voltera-commerce` (checkout templates, storefront
  redirect, partner pages). **Peak Lab equivalents require explicit approval before any install.**

### 4.8 UI/UX structure to follow
Layout (`app/layout.jsx`), Header/HeaderSearch, AnnouncementBar, ProductCard, ProductGrid,
ProductDetails (gallery, variant select, dynamic price, stock, qty, add to cart, specs, COA,
related), QuickView, Cart drawer + page, Account dashboard (`components/account/AccountClient.jsx`:
login/register/forgot/reset, profile, addresses, orders, order detail), COA library, track order,
loading skeletons, animations, responsive behaviour. Apply Peak Lab branding, logos, copy and
approved assets; no unnecessary redesigns or inconsistent components.

## 4A. Peak Lab backend facts (read-only checks via Novamira, 2026-12-20)

Method: `novamira/list-directory`, `novamira/read-file` (plugin READMEs/headers) and
`woocommerce/products-query` (3 rows). No PHP executed, nothing written.

**Platform:** WordPress 7.2, PHP 8.2, WooCommerce 11.3.2, Woodmart theme + Elementor, Cloudways
host, Object Cache Pro + Breeze (cache). No mu-plugins directory.

**NVM Headless Core v2.3.13 is installed and active** (`wp-content/plugins/nvm-headless-bridge`) —
the same transport Voltera uses, so Voltera's `src/lib/wp/*` and API routes port directly.
- REST namespace `/wp-json/nvm/v1`, all POST with `X-NVM-Bridge-Key`: `health`, `signin`, `register`,
  `logout`, `lost-password`, `reset-password`, `redeem-auth`, `track-order`, `me`, `me/update`,
  `me/orders`, `me/order`, `me/addresses`, `me/address`, `me/downloads`, `me/payment-methods`,
  `me/payment-method/delete|default`, `me/password`, `handoff-code`, `confirm-handoff`,
  `redeem-code`, plus `contact` (2.3.5+).
- Default storefront path contract (`path_defaults()`): `/`, `/shop`, `/product/{slug}`, `/cart`,
  `/contact-us`, `/account`, `/account/orders[/{order_id}]`, `/account/addresses`,
  `/account/details`, `/account/downloads`, `/account/payment-methods`,
  `/account/lost-password`, `/account/reset-password`, `/privacy-policy`,
  `/terms-and-conditions`, `/shipping-returns-policy`, `/api/checkout`, `/api/checkout-confirm`,
  `/api/cart/adopt`, `/api/auth/begin`, `/api/auth/callback`. Overridable via the
  `nvm_bridge_paths` option/filter (changing it = production write → needs approval).
- Traffic owner option `nvm_bridge_traffic_owner` defaults to WordPress; 301 cutover only when
  "Next.js owns customer traffic" is enabled. `http://localhost:3000` is accepted as a handoff
  origin **only** if `NVM_BRIDGE_DEV_ORIGINS` is defined in wp-config (do not enable on production).
- Optional catalogue revalidation sender → `POST {frontend}/api/revalidate` with
  `x-revalidate-secret` (needs `NVM_REVALIDATE_SECRET` in wp-config; off by default).
- Current option values (frontend URL, traffic owner, checkout skin, require account) are **not yet
  known**; `/nvm/v1/health` reports them but needs the bridge key.

**Product URLs:** WordPress permalinks are `/products/<slug>/` (Voltera's cart parser expects
`/product/`; adjust `slugFromPermalink`). ~127 published products, mixed `simple` (e.g. SKU `CR20`)
and `variable` (some variable parents have empty SKU). Sale pricing in use (regular/sale).

**COA = "Peak Lab Batch Verification" v1.6.0** (`pl-batch-verification`) — **different from Voltera**
(no `_coa_pdfs` product meta):
- Custom table `wp_pl_batches`: `batch_number` (unique, `CODE-YYYYMM-SEQ`), `compound_code`,
  `product_name`, `test_date`, `lab_name`, `lab_location`, `purity_result`, `coa_file_url` (webp/
  jpg/png/pdf), `coa_attachment_id`, `is_active` (one active batch per compound).
- Product ↔ batch link is by **SKU prefix**: longest-match compound code from the variation SKU
  (fallback parent SKU). One batch covers all strengths of a compound. Excluded SKUs list
  (`pl_bv_excluded_skus` filter) for kits/cases/accessories.
- Orders stamped at creation with line-item meta `_pl_batch_number` + public `Batch`.
- Public lookup today: `/verify` page (`[pl_verify_batch]`, `?batch=`), admin-ajax
  `pl_bv_verify_batch` and `pl_bv_verify_order` (order no. + billing email), shortcodes
  `[pl_batch_panel]`, `[pl_batch_strip]`. **No REST endpoint** — headless COA data needs a
  read-only source (e.g. a small REST route or bridge companion), which is a production change
  requiring approval; alternatively proxy the existing nopriv AJAX server-side for lookups.

**Rewards = "Peak Lab Rewards" v3.9.1** (`peak-lab-credit`): points ledger in user meta
`_peak_lab_balance_ledger`; 100 pts = $1; min redeem 1,000 pts; 90-day expiry; earn on Completed
(5% Zelle gateway `alg_custom_gateway_1`, 2% others); auto-applies at checkout as a negative fee
(classic checkout); guest pending credits CPT `plb_pending_credit`; `/peak-lab-rewards/` page.
Balance is not exposed via REST — showing it in the headless account needs a read path (approval).

**Other relevant active plugins:** WooCommerce Memberships 1.24 (check for members-only rules),
AffiliatePress Pro + Coupon Code (not AffiliateWP — Voltera's `affwp_ref` logic does not apply),
WPC Frequently Bought Together (upsells), FiboSearch, Nextend Social Login, Secure PCI Gateway for
NMI + Custom Payment Gateways (Zelle etc.), Route App (shipping protection fee), ShipStation, AST Pro,
TrackShip, CWILL/ParcelPanel (tracking), ATUM inventory, Rank Math (redirects/SEO), GTM4WP, Stape,
Omnisend, FluentCRM, Google Auto-fill Address, PDF Invoices, Code Snippets + WPCode.

## 5. Feature requirements

- **Auth/accounts:** login, registration, password recovery/reset, secure session, persistence,
  logout, dashboard, profile, billing/shipping addresses, order history, order detail, status /
  tracking, saved carts where supported — all real data from WooCommerce, no mock customers.
- **Catalogue/cards:** names, images, descriptions, categories, attributes, strengths/variations,
  regular/sale prices, stock, SKUs, COA, product meta, related products — on home, shop, category,
  search, related sections. No hardcoded product data in the final integration.
- **Product pages:** gallery, variation select, variation-driven price/sale/stock, qty, add to cart,
  description, specs, COA/lab reports, related products.
- **Cart (critical):** Store API sessions, httpOnly tokens, simple + variable products, sync,
  qty/remove, persistence, customer cart restoration, coupons, drawer/mini cart, totals, shipping,
  taxes, upsells/free products only where Peak Lab actually has them, checkout handoff, clearing after
  order. WooCommerce computes every financial figure; **never duplicate price/discount/tax/shipping
  logic in Next.js.** Use Peak Lab's real business rules.
- **COA:** reuse Peak Lab's existing COA plugin/meta structure; multiple COAs, batch/lot numbers,
  search/filter, per-product display. Never use Voltera COAs.

## 6.0a Owner decision (2026-12-21) — live store connected, still NO WordPress changes

Replaces the "keep test WordPress" choice and the parts of §6.0 that forbid production cart sessions,
customer accounts and the related NVM calls. There is no test WordPress any more.
- Connect only through what is already installed: the public Store API and NVM Headless Core 2.3.13
  with the existing bridge key. Signing up on the storefront creates a real WordPress customer; carts
  create normal WooCommerce sessions — that is intended (behave exactly like WordPress / Voltera).
- Still NEVER: change WordPress (plugins, settings, options, snippets, wp-config, theme, database), run
  PHP, use Novamira at runtime (Novamira = read-only inspection by Claude only), touch NVM settings
  (traffic owner stays WordPress, no redirects, checkout skin off, maintenance off), place real orders,
  touch payment gateways. Customers on peaklabpeptides.com must notice nothing.
- Test accounts only with the owner's own email; at most a few sign-ups; don't spam password resets.
- If something needs a WordPress change: don't make it, list it in the report.
- No push/deploy without the owner saying "push".

## 6.0 Owner directive (2026-12-20) — NO production modifications in this phase

The owner has stated explicitly: **no modification of the live Peak Lab WordPress site under any
circumstances during this development phase.** This overrides any earlier "ask for approval"
wording — do not even propose to perform a production change now; only document it.

- Do **not** create/install/activate custom APIs, plugins, code snippets, REST endpoints or any
  backend functionality on production.
- Do **not** execute PHP on production (no `novamira/execute-php`), modify database records,
  change settings, or install/update plugins.
- Do **not** create production cart sessions, customer accounts, test orders, or trigger customer
  emails (no Store API `/cart*` calls, no bridge `signin/register/lost-password/handoff-code` calls
  against production).
- Do **not** interfere with checkout, payment gateways, active customer sessions or order processing.
- Reuse NVM Headless Core 2.3.13 as-is; follow Voltera for architecture and UI/UX.
- Fetch real public data only through existing, verified **read-only** APIs (Store API
  `GET /wp-json/wc/store/v1/products…`, Novamira read-only abilities), sparingly and cached.
- Everything else (COA batches, rewards, auth, cart, checkout testing) is built **locally**, with
  local fixtures or an isolated test WordPress. Missing WordPress endpoints are **prepared locally
  and documented** (`integrations/wordpress/`, `docs/production-requirements.md`), never installed.
- Do not halt development because an endpoint is unavailable: implement everything that can be
  done safely, behind adapters with fixture fallbacks.
- No commit, push or deploy without explicit authorisation.

## 6.1 Owner rule — checkout and thank-you page stay on WordPress (2026-12-20)

**Never build a checkout page or an order-confirmation / thank-you page in Next.js.** Both are the
native WooCommerce pages on WordPress (payment gateways, Rewards auto-apply, Route, Memberships
pricing and order processing all run there). The storefront only:
- `GET /checkout` (route handler, not a page) → `/api/checkout`: NVM `/handoff-code` → redirect to
  WooCommerce; `/api/checkout-confirm` → NVM `/confirm-handoff` → final native checkout URL.
- `/api/cart/adopt`: return leg (back to shop, cancelled payment, or the link on WooCommerce's own
  thank-you page) → NVM `/redeem-code`; adopts the WooCommerce cart token (empty after an order).
- Without an isolated test WordPress (`sessionBackend()` in `src/lib/wp/backend.js`), `/checkout`
  returns to `/cart?error=checkout_unavailable_locally` with an explanation. The client router
  (`src/router.js` `SERVER_PATHS`) never intercepts `/checkout` or `/api/*` links.
- The mock `CheckoutPage` / `ConfirmationPage` screens and `/order-confirmed/*` route were removed;
  `saveOrder` (browser-only fake orders) was removed from `src/orders.js`.

## 6.2 Owner rule — the UI is client-approved (2026-12-20)

The storefront's current UI/UX has been **approved by the client**. Do not redesign, re-lay out or restyle
approved screens to look like Voltera. Voltera is the reference for **backend integration only** (transport,
sessions, cart, account, checkout handoff, catalogue/COA data). Wire real data into the existing components;
change UI only when the user explicitly asks for a specific UI change.

## 6. Production protection — MANDATORY

The live site has active customers and orders. **Treat it as strictly read-only** unless the user
explicitly authorises a specific write.

Allowed without asking: lightweight, targeted, read-only calls (e.g. via `novamira-peaklabpeptides`
or public Store API GETs) to understand products, plugins and configuration.

Never, without explicit approval:
- Change WordPress files, database, WooCommerce settings, orders, customers, payment gateways,
  checkout, sessions, plugins (install/activate/update/deactivate/remove), themes, code snippets,
  DNS, production caches, SEO configuration or existing redirects.
- Create test orders, test customer accounts, or real WooCommerce cart sessions on production.
  (A token-less Store API `GET /cart` creates a session — do not call it against production.)
- Enable headless routing, storefront redirects or 301 cutover.
- Use Novamira's `mcp-adapter-execute-ability` for anything that writes. Inspect an ability with
  `mcp-adapter-get-ability-info` first; if unsure whether it writes, don't run it.

Read permission never implies write permission. If a production change becomes necessary: explain
purpose, expected impact, risks and rollback, then **wait for approval**.

## 7. Production resource usage

- Prefer local files, the Voltera reference and previously retrieved data.
- Targeted requests with `_fields`, bulk paging (100/page), no per-product loops, no polling, no
  concurrent bursts, no full exports or heavy queries.
- Server-side catalogue caching (`revalidate` + tags); dedupe requests.
- **Never publicly cache** customer, cart, account or order data (`private, no-store`).
- Stop immediately on timeouts, 5xx or signs of slowness, and report.

## 8. Testing and environments

| Environment | Permissions |
|---|---|
| Local Peak Lab project | Full development. |
| Isolated WordPress (local Docker / staging) | Plugin tests, auth, registration, carts, test orders, payment sandbox, webhooks, redirects. Voltera's `tests/wordpress/*/docker-compose.yml` is a pattern. |
| Production `peaklabpeptides.com` | Read-only, lightweight. Nothing else without explicit approval. |
| Voltera project | Read-only reference. Never modify. |

Never experiment on production.

## 9. Git and deployment

Without explicit authorisation, do **not**: commit, push, deploy, modify production WordPress,
install/update production plugins, change production environment config, DNS, or activate SEO
cutover/redirects. Never commit secrets (`.env*`, keys, application passwords).

## 10. Running locally

```sh
npm install
cp .env.example .env.local   # defaults: CATALOG_SOURCE=snapshot, no backend
npm run dev                  # Next.js on http://localhost:3000
npm test                     # production guard + COA matching
npm run build && npm start
```
With the defaults the site makes **no** requests to the live WordPress site. Refresh the snapshot
only deliberately and rarely (4 sequential public GETs, ~1.7 MB, ~25 s of WordPress time) — there is
no script for it on purpose; do it by hand and record it in the progress log.

Visual checks: headless Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`
(`--headless=new --screenshot`). Append `?preview` to skip the age gate.

## 11. Deployment and rollback (planned, not active)

- Deploy the frontend to a preview environment first; production frontend deploy only on approval.
- Cutover (approval required): DNS for `www`, WordPress storefront redirect module, 301 map.
- Rollback: revert DNS / disable storefront redirect so `peaklabpeptides.com` serves WooCommerce
  natively again; redeploy previous frontend build. Document exact steps before any cutover.

## 12. Progress log

- 2026-12-20 — `novamira-peaklabpeptides` MCP server configured (local scope). Voltera inspected;
  this CLAUDE.md written. Local Vite site runs on mock data. **No implementation started — waiting
  for the next instruction.**
- 2026-12-20 — Read-only Novamira plugin checks done (≈8 lightweight calls: directory listings,
  README/header file reads, one 3-product query). Findings in §4A.
- 2026-12-20 — Owner directive: no production modifications at all this phase (§6.0).
- 2026-12-20 — Migration step 1: Vite → Next.js 15 App Router; live catalogue mapping; production
  guard in code; COA/Rewards adapters + prepared (not installed) companion plugin; docs in
  `docs/production-requirements.md`. Production traffic used: 4 public Store API GETs (catalogue
  snapshot, 129 products / 113 variations, saved to `fixtures/store-api/`), 3 Novamira read-file calls
  (COA plugin main file, Rewards credit-core.php, NVM main file). Verified: `npm test` 10/10,
  `next build` OK, home/shop/kits/product/COA/policy pages render with live data (headless Chrome).
- 2026-12-20 — Owner rule §6.1: checkout + thank-you stay on WordPress. Removed mock checkout and
  confirmation screens; `/checkout` is now the NVM handoff route; ported session/handoff helpers and
  `/api/checkout`, `/api/checkout-confirm`, `/api/cart/adopt`. No production calls. `npm test` 12/12,
  build OK.

- 2026-12-20 — Product images proxied via Next image optimizer (user saw broken hotlinked images).
  Cart + account integration ported from Voltera with local Store API / NVM emulators (no production
  calls). `npm test` 16/16, build OK; drove add-to-cart, quantity, coupon refusal, register, address
  save, order-not-found and track-order in headless Chrome without console errors.

- 2026-12-20 — COA library rebuilt in Voltera's layout with Peak Lab's real COAs (snapshot of the live
  public COA page: 1 GET; plus 1 product-page GET, 1 public pages-list GET and 4 Novamira read-only
  `list-directory` calls on wp-content/uploads to locate documents). Nothing written to production.
- 2026-12-20 — Owner rule §6.2: all UI changes reverted to the client-approved design (product page,
  product COA section, COA library + detail, cart drawer/page/summary, account, track order, shop tabs);
  backend integration kept and re-wired into the approved components. Voltera CustomSelect removed.
  Verified in headless Chrome: add to cart, qty, register/sign-in/wrong password, address + details save,
  forgot password, track order (not found), COA pages with real data. `npm test` 16/16, build OK.
- 2026-12-20 — Backend batch 2 (see §3): auth return, contact relay, attribution + prepared WP reader
  (R7), verify-by-order, SEO metadata/JSON-LD/sitemap/robots, inactive 301 map. Production traffic: 1
  Novamira read-only `read-file` (NVM includes/contact-relay.php). Nothing written to production; no
  production cart/account/bridge calls (guard). `npm test` 31/31, build OK, browser checks OK.

- 2026-12-21 — Home page: BulkSavings now shows the real WooCommerce 10-vial kit products
  (`KIT_SLUGS`, WC price/regular/image, adds the kit ×1) instead of design-computed tier prices; the
  3/5/10-vial picker was removed. Membership 3-Month/Yearly prices read from WC. No production calls.

- 2026-12-21 — Novamira connection verified (2 read-only calls: list-directory, README read).
  COA library can now be read live (`COA_SOURCE=live`: anonymous GET of the public
  /certificate-of-analysis/ page, parser `src/lib/coa/parse-library.js` = 48/48 identical to the
  snapshot, 12 h cache + memo, 30 min back-off; guard allows exactly that page, `kind: "page"`).
  The COA library travels with the catalogue payload (`setCoaLibrary`). `/api/revalidate` added for
  NVM's revalidation sender (R9, off on WordPress). Live catalogue attempt: production Store API took
  13 s for a 1-product id-only GET and the full read timed out → stopped, `.env.local` back to
  `CATALOG_SOURCE=snapshot` (R10). Production traffic: 1 COA page GET, ~4 catalogue GETs (timed
  out), 1 tiny probe GET. Nothing written. `npm test` 36/36, build OK.

- 2026-12-21 — **Backend connected (owner decision: data live, transactions on a test site).**
  - Public data from the live store (CATALOG_URL, anonymous GETs only, guard-enforced): catalogue
    (`CATALOG_SOURCE=live`, ≤1 refresh/hour in the background, last good copy `.local/catalog-live.json`,
    a read slower than 10 s stops it and retries wait for 01–06 New York; seeded as slow after the 13 s
    probe), COA library (`COA_SOURCE=live`), free-shipping threshold (NVM `/shipping-rule`, public).
  - Isolated test WordPress: `npm run wp:test` (WordPress Playground, no Docker) → http://127.0.0.1:9400,
    WooCommerce 11.4.1 + NVM Headless Core 2.3.13 (read-only copy from the live site, `.local/wordpress/
    plugins`), Peak Lab's real catalogue imported with the LIVE ids (129/113), offline TEST payment only,
    all mail caught in `wp-content/test-mail.log`. Files: `tests/wordpress/peak-lab/` (blueprint, setup.php,
    mu-plugin: localhost-only guard, NVM_BRIDGE_DEV_ORIGINS, mail catcher, SQLite `BINARY` shim).
  - `.env.local`: WOOCOMMERCE_URL=http://127.0.0.1:9400, NVM_BRIDGE_KEY = test key; the live key kept as
    NVM_BRIDGE_KEY_LIVE_UNUSED. Verified end to end: cart (WC totals), register, sign in/out, wrong
    password, reset mail, address save, checkout handoff → native WC checkout → test order #66001 →
    WC thank-you → storefront cart empty → order in account, track-order (wrong email refused),
    contact relay. No production writes; production traffic this step: 21 Novamira read-file + 3
    list-directory (plugin copy). `npm test` 41/41, build OK.

- 2026-12-21 — **Live store connected (owner decision §6.0a).** Guard switch `ALLOW_LIVE_SESSIONS`;
  snapshot/design/emulator/test-WordPress data paths removed; "Store not connected" state; COAs live
  only; design-only pricing rules and sample data removed; affiliate links → AffiliatePress on WordPress;
  checkout button "Checkout opens at go-live"; `vercel.json` (framework nextjs). Tested on localhost
  against peaklabpeptides.com: live catalogue (129 products / 113 variations / 12 best sellers), COA
  library (52 batches), product/COA/membership pages, guest cart add/update/remove, coupon WINTER20
  (−$25.08) and unknown code refused, Route fee and WC total in the cart page. Checkout Gate source not
  readable without DB access (Code Snippets); guest Store API add-to-cart is NOT blocked. Accounts not yet
  tested (waiting for the owner's email). Production traffic: public GETs + one guest cart session
  (emptied); Novamira read-only: wpcode/list-snippets (0 active), 3 list-directory. Nothing written to
  WordPress. `npm test` 49/49, build OK without env vars.
- 2026-12-29 — `/deals` and `/compare` built from the client's design files (branch `deals-compare`, not pushed): `src/screens/DealsPage.jsx`, `ComparePage.jsx`, `src/data/deals.js`, `compare.js`, `src/styles/`. Prices, stock and lots are live; chemical identity (CAS, formula, weight) is the client's own list. WINTER20's end is `PROMO.ends` in `src/data/promos.js`: the Deals page drops the code by itself, the announcement bar does not. "Follow for 5% off" is not built.

## 13. Known issues / open questions / remaining tasks

- Migration path decided (2026-12-20): convert in place to Next.js, incrementally (step 1 done).
- Done (2026-12-20): plugin inventory, NVM core routes/paths, COA and Rewards data models (§4A).
- Still unknown: NVM option values (frontend URL, traffic owner, require account, checkout skin);
  WooCommerce Memberships restrictions; shipping zones/free-shipping threshold; category/attribute
  structure; whether a 2FA plugin protects staff logins (no Wordfence listed).
- COA batches and Rewards balance: companion endpoints prepared locally, not installed (R1, R2 in
  `docs/production-requirements.md`). Rewards discount never appears in Store API cart totals (applies
  only for logged-in users at native checkout) — cart UI must explain this.
- Design-phase pricing rules in the UI conflict with / are unverified against WooCommerce (R5): volume
  tiers vs separate 10-vial kit products (GLP-3 5 mg kit $560 = $56/vial vs UI "$37.63 each"), promo
  CYBER5378, free shipping/gift thresholds, member discount. Owner to confirm.
- Next increments: (1) port Voltera cart/account/auth/checkout routes + WooCommerce-backed CartContext,
  fixture backend when no isolated WP is configured; (2) server-rendered `/shop` and `/product/[slug]`
  (SEO, Voltera layout); (3) product details section for WC long descriptions; (4) account Rewards
  panel; (5) isolated WordPress (Docker, Voltera `tests/wordpress` pattern) with NVM 2.3.13 + plugins.
- Catalogue payload in HTML is ~350 KB (whole catalogue sent to the client); trim when pages become
  server-rendered.
- Obtain server-only env values for an **isolated** environment (`WOOCOMMERCE_URL`,
  `NVM_BRIDGE_KEY`, read-only `WC_CONSUMER_KEY/SECRET`). `.env.local` exists but is empty.
- Set up an isolated WordPress copy for cart/checkout/auth testing.
- Build the 301 redirect map from current Peak Lab URLs.
