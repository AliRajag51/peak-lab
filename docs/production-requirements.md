# Production requirements — prepared, NOT performed

Status: **nothing in this document has been done on peaklabpeptides.com.** The owner has forbidden
any production modification during the current development phase (CLAUDE.md §6.0). Each item lists
what would be needed later, why, its impact and its rollback, so a future cutover can be planned and
approved deliberately. Test every item on an isolated WordPress copy first.

Facts below come from read-only checks on 2026-12-20 (plugin READMEs and source files via Novamira,
public Store API reads).

---

## R1. Read API for COA batches (Peak Lab Batch Verification v1.6.0)

- **Why:** batches live in the custom table `wp_pl_batches`; the plugin exposes only the `/verify` page,
  two admin-ajax actions (`pl_bv_verify_batch`, `pl_bv_verify_order`) and shortcodes. No REST route.
  The storefront currently uses the local fixture `src/data/certificates.js` (same batch numbers/files).
- **Prepared:** `integrations/wordpress/peak-lab-headless-companion/` → `POST /wp-json/peaklab/v1/batches`.
  Read-only SELECT of the table, cached 10 min in a transient, protected by NVM Headless Core's own
  `rest_permission` (bridge key + throttle). Inert if NVM Headless Core is absent.
- **Storefront switch:** `COA_SOURCE=companion` (`src/lib/coa/source.js`). Matching rules already mirror
  the plugin (longest SKU-prefix compound code, excluded SKUs `CASE-1..4`, `SP-KIT`).
- **Impact:** one indexed query per 10 minutes at most. No writes, no hooks on orders or checkout.
- **Rollback:** deactivate the companion plugin; storefront falls back to `COA_SOURCE=fixture`.
- **Alternative with zero install:** none that is safe. Proxying the nopriv admin-ajax lookup would
  only answer one batch at a time and boots full WordPress per call.

## R2. Read API for a customer's Rewards balance (Peak Lab Rewards v3.9.1)

- **Why:** the points ledger is user meta `_peak_lab_balance_ledger`; there is no REST/bridge route.
- **Prepared:** same companion → `POST /wp-json/peaklab/v1/me/rewards { auth }`. The customer is
  resolved from the NVM session (`NVM_Headless_Bridge::affiliate_user`, public wrapper of
  `require_user`), never from a caller-supplied id. Uses the plugin's own
  `plb_get_available_balance()` and `plb_ledger_get_raw()`. Read-only, `Cache-Control: private, no-store`.
- **Storefront switch:** `REWARDS_SOURCE=companion` (`src/lib/rewards/source.js`). Default is a clearly
  marked sample balance.
- **Important behaviour (no change needed):** `plb_auto_apply_at_checkout` applies points only when
  `is_user_logged_in()`. Store API cart calls from the storefront are not logged-in requests, so the
  **headless cart total will not include the Rewards discount**; it is applied on the native WooCommerce
  checkout after the handoff. The storefront must say so and must never compute it itself.
- **Rollback:** as R1.

## R3. NVM Headless Core configuration (plugin already installed, v2.3.13)

All of these are option changes, i.e. production writes. **Not to be done in this phase.**

| Setting | Needed for | Notes |
|---|---|---|
| Frontend URL / allowed origins | checkout handoff, auth return | Must be the deployed storefront origin (never localhost on production). |
| `nvm_bridge_paths` | redirects into the storefront | Default contract matches this project (`/product/{slug}`, `/cart`, `/account/...`). WordPress product permalinks are `/products/<slug>/`; only the 301 map needs that. |
| Traffic owner = Next.js | SEO cutover | Turns on 301s from WordPress pages. Cutover only. |
| `NVM_REVALIDATE_SECRET` (wp-config) | instant catalogue refresh | Optional; storefront falls back to time-based revalidation. Needs an `/api/revalidate` route (not built yet). |
| `NVM_BRIDGE_KEY` shared secret | every bridge call | Generate per environment; never reuse the test key on production. |

- Current values are unknown: reading them needs the bridge key (`/nvm/v1/health`) or executing PHP,
  both out of bounds now.

## R4. Read-only WooCommerce REST key (optional)

- Voltera also reads `/wc/v3` with a read-only consumer key. Peak Lab does **not** need it so far: the
  public Store API returns names, prices, sale prices, stock state, images, categories and variations.
  Creating a key is a production write → not done. Revisit only if a needed field is missing
  (e.g. exact stock quantities, which the Store API exposes only as `low_stock_remaining`).

## R5. Business rules that must be confirmed in WooCommerce before go-live

The current UI still contains design-phase rules that run in the browser-only (fixture) cart. In the
WooCommerce-backed cart they are replaced by WooCommerce's own totals, but the **displayed promises**
must match what WooCommerce actually charges:

| UI rule (local) | File | Observed in WooCommerce | Action |
|---|---|---|---|
| Volume tiers: 3 = 15% off, 5 = 1 free, 10+ = 40% off | `src/data/pricing.js` | No quantity-discount plugin listed. 10-vial kits are **separate products**, e.g. GLP-3 5 mg kit **$560** (= $56/vial) vs UI "10+ vials 40% off, $37.63 each". | Owner to confirm the real rule; likely show kit products instead of computed tiers. |
| Promo `CYBER5378`, $53.78 off over $180 | `src/data/promos.js` | Unknown (coupons not readable without admin). | Use WooCommerce coupon validation via Store API in the real cart. |
| Free shipping ≥ $200, free 10 ml BAC ≥ $450, next-day ≥ $800 | `src/data/rewards.js` | Unknown (shipping zones not read). | Confirm; display WooCommerce's shipping rates. |
| Member discount 20% | `src/data/member.js` | Read 2026-12-22: Woodmart `functions.php` (`plp_*`) charges it for active members and carts holding a membership. | Done; see R13 for signed-in members. |
| Order rewards copy vs Peak Lab Rewards points | `src/data/rewards.js` | Points: 100 = $1, min 1,000, 90-day expiry, 5% Zelle / 2% other. | Align copy with the real points programme. |

## R6. SEO cutover (later phase)

- One-to-one 301 map from WordPress URLs (`/products/<slug>/`, `/product-category/<slug>/`, pages) to
  storefront routes, in `src/old-links.js` (Voltera pattern). Rank Math redirections are readable
  read-only (`rank-math/get-redirections`) when the map is built.
- Activation = NVM traffic owner switch + DNS. Rollback = switch back to WordPress ownership.

## R7. Order source (attribution) reader — prepared, not installed

- **Why:** orders placed through the headless storefront reach the WooCommerce checkout by a server
  handoff, with no referrer and no campaign tags, so WooCommerce's Order Attribution records them as
  "direct". The storefront middleware (`src/middleware.js`, `src/lib/attribution.js`) keeps the real
  first/last non-direct source in the first-party `pl_attr` cookie (domain `.peaklabpeptides.com`, so
  only useful once the storefront runs on `www.peaklabpeptides.com`).
- **Prepared:** `integrations/wordpress/peak-lab-attribution-bridge.php`, a **log-only** plugin. On
  each new order it saves `_peak_lab_attribution` and `_peak_lab_attribution_compare` order meta. It
  never changes WooCommerce's own fields, never blocks an order (every step is wrapped), and has an
  Off switch plus a wp-config kill switch (`PEAK_LAB_ATTRIBUTION_BRIDGE`).
- **Impact / risk:** one meta write per new order; no customer-facing change. PHP not linted locally
  (no PHP runtime here): lint and test on the isolated test WordPress first.
- **Rollback:** switch to Off, or deactivate the plugin. Saved meta is inert.
- **Status:** not installed (owner directive §6.0).

## R8. Contact form relay — already available, nothing to install

- `/api/contact` posts to NVM Headless Core 2.3.13 `POST /nvm/v1/contact` (`includes/contact-relay.php`,
  read once, read-only, 2026-12-20): `wp_mail()` to the fixed `support@peaklabpeptides.com`, fixed
  sender, plain text, hourly limits, 10-minute de-duplication. Nothing touches WooCommerce or orders.
- Needs only the bridge key on the server. Until an isolated test WordPress is configured, the local
  emulator validates the same way and prints the message to the dev-server log (no email).

## R9. Instant updates (WordPress tells the storefront what changed)

Our plugin **Storefront Updates** (`integrations/wordpress/storefront-updates`, the same file as in the StrikePoint
repository) posts one short message to `{frontend}/api/revalidate` when something the storefront shows is saved:
products, prices, pictures, stock status, certificates, posts, pages, the sale banner's code, deal and gift settings.
A sale that only lowers the count sends nothing. It is sent after the visitor's answer, so no save or order waits.

- Address and key are NVM Headless Core's own (Frontend URL and bridge key). The header carries an HMAC of the key,
  never the key; the storefront works out the same from `NVM_BRIDGE_KEY`. No new environment variable.
- The storefront reads that part again on the next view (`src/lib/wp/changes.js`), at most every 10 seconds, once a
  minute while WordPress is slow. The timed refresh stays, so a lost message only means waiting for it.
- Last result and an "Update the website now" button: WooCommerce > Website updates.
- NVM Headless Core's older sender (`NVM_REVALIDATE_SECRET`) stays off; it misses edits made in the classic editor.
- Rollback: deactivate the plugin.

## R9b. Stock options and the "Notify me" list (Devin, 31 Dec 2026)

Our plugin **Peak Lab Stock Options** (`integrations/wordpress/peak-lab-stock-options`) adds one choice to every product
and size, "Website stock option": Automatic; out of stock; out of stock, in testing; out of stock, backorders allowed.

- It answers WooCommerce's own stock questions, so the cart and checkout follow it. Stock counts are not changed.
- The storefront reads it from the Store API (`stock_availability.class`: `pl-in-testing`, `pl-notify`), see
  `src/lib/catalog/map.js` and `src/data/stock.js`. Without the plugin there is no "Notify me" anywhere.
- WooCommerce's "Allow" backorders stays silent, as in WooCommerce: many sizes use it and are sold as usual. "Allow,
  but notify customer" shows the backorder note.
- "Notify me": `/api/notify` -> `POST /peaklab/v1/restock` (key check of NVM Headless Core) -> its own table. One email
  through WooCommerce's mailer about 10 to 15 minutes after the size can be bought again. List: WooCommerce > Notify me list.
- 1.1.0: "backorders allowed" can carry a day it is expected to ship again (`pl-ships-2027-01-15` in the class). Product page,
  quick view and cart show it.
- 1.2.0: the day after, the choice goes back to Automatic by itself. WooCommerce > Backordered products lists them with
  a "Back in stock" button.
- **Status:** 1.0.0 live since 31 Dec 2026.
- Rollback: deactivate the plugin.

## R10. Store API response time on production (observed 2026-12-21)

One anonymous `GET /wp-json/wc/store/v1/products?per_page=1&_fields=id` took **13 s**; the full
catalogue read (100 products a page) exceeded the storefront's 20 s timeout, so the storefront fell
back to its snapshot. Per CLAUDE.md §7 no further catalogue requests were made, and local
development is back on `CATALOG_SOURCE=snapshot`.

Before the storefront reads the catalogue live (`CATALOG_SOURCE=live`), the owner/host should check
why uncached REST requests are slow (PHP workers, Object Cache Pro, plugins hooking REST, WAF). The
storefront already limits itself to sequential reads, an hourly cache, an in-memory copy and a
30-minute back-off after a failure; with R9 enabled the cache can be much longer.

## R11. Read-only public data the storefront uses from production (no change needed)

Allowed by `src/lib/wp/production-guard.js`, anonymous GET only, cached:

| Data | Endpoint | Refresh |
|---|---|---|
| Catalogue (products, variations, prices, stock, images, descriptions, categories) | `/wp-json/wc/store/v1/products…` (4 sequential pages) | ≤ 1/hour; after a slow (>10 s) or failed read only in 01–06 New York time; last good copy in `.local/catalog-live.json` |
| COA library | `/certificate-of-analysis/` (public page) | ≤ 2/day |
| Free-shipping threshold | `/wp-json/nvm/v1/shipping-rule` (NVM 2.3.13, public) | ≤ 1/hour |

Cart, account, sign-in, orders, contact and checkout handoff go to `WOOCOMMERCE_URL`, which in
development is the isolated test WordPress (`npm run wp:test`). Switching them to production is a
go-live decision that needs the owner's explicit authorisation, and for checkout from a non-production
origin a wp-config change (`NVM_BRIDGE_DEV_ORIGINS`) that will not be made.

## R12. Go-live items that need a WordPress setting (owner decision 2026-12-21 — not changed)

The storefront is connected to the live store for catalogue, COAs, accounts and cart. These need a
WordPress-side change and are therefore **off** until go-live:

| Item | Needs on WordPress | Effect until then |
|---|---|---|
| Checkout handoff (`/checkout` → NVM `/handoff-code`) | NVM Headless Core → Frontend URL = the storefront address (or `NVM_BRIDGE_DEV_ORIGINS` in wp-config for localhost — never on production) | Button reads "Checkout opens at go-live"; guard refuses `handoff-code`, `confirm-handoff`, `redeem-code` |
| Return-from-WordPress sign-in (`/api/auth/begin|callback`) | Same Frontend URL setting (NVM `redeem-auth`) | Off; storefront sign-in works directly |
| Contact / wholesale forms (NVM `/contact`) | Not on the owner's live-route list (would email support@) | Form shows an error; allow by adding `contact` to `LIVE_BRIDGE_ROUTES` when approved |
| Rewards balance in the account | A read route (R2) | Not shown; earned/redeemed at WooCommerce checkout as today |
| Instant updates | Plugin Storefront Updates (R9) | The timed refresh only |

## R13. Signed-in members' prices in the storefront cart (not changed, needs approval)

WordPress gives an active member 20% off through `plp_is_active_member()`, which reads the logged-in user.
The storefront's cart calls carry a Cart-Token but no logged-in user, so WooCommerce prices that cart as a
guest: a member sees full prices until the WordPress checkout, where they are signed in and the 20% applies.
A cart that holds a membership is not affected (the 20% applies at once).

Needed on WordPress: let the token's own customer count as the member for Store API cart requests (for
example in `plp_is_active_member()`, after the bridge has verified the token), tested on a copy first.
The storefront needs no change: `src/data/member.js` already recognises the discounted lines.

## R14. Bulk pricing and "codes do not stack with bulk pricing" (prepared, not installed)

Devin, 22 Dec 2026: "Don't let codes stack with bulk pricing", then "the same for Peak Lab when that launches".

- **Prepared:** `integrations/wordpress/peak-lab-deals.php`. WooCommerce charges the bulk prices the storefront shows
  (3 = 15% off, 5 = 1 free, 10+ = 40% off) and percentage codes such as WINTER20 skip every bulk-priced line, 10-vial
  kits included. Fixed-amount codes and the 20% member discount are unchanged. Checked: PHP syntax and the price rules
  (same cents as `src/data/pricing.js`). **Not** checked in a real Peak Lab cart: there is no test copy of the store.
- **Install at launch**, with the owner's approval, before the storefront's checkout button is opened. It changes prices on
  the current WordPress shop too, from the moment it is active. Test first: 10 vials with WINTER20, a mixed cart, a kit
  with WINTER20, a member's cart, a fixed-amount code.
- **Storefront:** `src/data/codes.js` already shows the same rule.
- **Rollback:** deactivate, or `define( 'PEAK_LAB_DEALS', false );` in wp-config.php.
- **To confirm with Devin:** whether the 20% member discount should also stop on bulk pricing (10 vials + membership is
  52% off today's rules).

## R15. Membership in the account and for signed-in members' carts (prepared, not installed)

Facts read on live 22 Dec 2026 (read-only, with the user's OK): plans are bought, not subscriptions. 3-Month = 90
days, Yearly = 365 days, Lifetime = no end. The plugin's own discount rules are off; the 20% is the theme's
`plp_*` code. A new purchase while active restarts the term (cumulative purchases off).

- **Prepared** in `integrations/wordpress/peak-lab-headless-companion/`: `POST peaklab/v1/me/membership` (plan, status,
  dates, can cancel, can renew) and `POST peaklab/v1/me/membership/cancel` (the plugin's own `cancel_membership()`,
  only for the customer's own membership), plus R13: the 20% for a signed-in member's storefront cart.
  `peak-lab-deals.php` treats that cart as a member's too. PHP syntax checked; not run in a real Peak Lab store.
- **Storefront:** Account > Membership shows each membership with Cancel (while active) and Renew (once ended), and
  the cart hides the membership offer from members. Off until `COMPANION_INSTALLED=on` (production guard).
- **Install at launch**, with the owner's approval, on a test copy first: a member's cart shows member prices, a
  member cancels and loses the 20%, an ended member renews.

**Tested 22 Dec 2026 on a staging copy** (gray-spoonbill, Hostinger; Peak Lab's 129 products and 113 sizes, its three
plans, WINTER20, WooCommerce Memberships 1.24, NVM 2.3.13, the theme's `plp_*` member pricing, both plugins above),
through the storefront: 1 vial + WINTER20 = 20% off; raised to 10 vials the code is taken off; a 10-vial kit refuses
the code; a membership in the cart takes 20% off the vials at once; a signed-in member's cart gets member prices
($29.73 → $23.78, and 10 vials $14.27 each = 40% then 20%); Account > Membership shows the plan; Cancel ends it and the
cart goes back to full price; a customer without a membership sees none. A signed-in customer's cart now starts from
their own account cart (NVM `/account-cart-token`, added to the live route list) so WooCommerce knows the member.

## R16. Affiliate and friend referrals, and the Welcome page (storefront done; one companion route to install)

Facts read on live 22 Dec 2026 (read-only): two referral programs run side by side.

- **Affiliates (AffiliatePress 4.0 + Pro 3.6):** links carry `?afref=<affiliate>`, cookie 30 days, fancy URLs off.
  **Storefront:** `src/middleware.js` keeps `afref` (and `campaign`, `sub_id`) in cookie `pl_aff` for 30 days, first
  affiliate keeps the credit; `api/checkout-confirm` adds them to the WordPress checkout address so AffiliatePress
  records the visit and credits the order (as on StrikePoint). Nothing to install.
- **Refer a friend, "Give $25, Get $25" (plugin `peak-lab-credit` 3.9.1):** each customer has a coupon code (7,700
  coupons exist; $25 fixed cart, $125 minimum, individual use, one per customer, first order only for signed-in
  buyers). The link is `/r/<code>`: cookie `plb_ref` = `code|unix time` for 30 days, then `/welcome/` with
  `utm_source=friend&utm_medium=referral&utm_campaign=refer_a_friend`; the coupon goes on once the cart reaches $125.
  **Storefront:** `src/app/r/[code]/route.js` does the same and sets `plb_ref` on `.peaklabpeptides.com`, so the
  WordPress checkout reads it and pays the friend; `api/cart` puts the code on the cart at $125 (not when the customer
  chose another code; taken off by the customer, it stays off for the visit); the cart drawer, cart page and the new
  `/welcome` page show it.
- **Install with the companion (approval):** `POST peaklab/v1/referral-visit`, which answers whether a code is active
  (unknown codes go to the shop, as on WordPress) and counts the click in the friend's statistics. Until it is
  installed, any well-formed code is kept (WooCommerce still checks it before taking $25 off) and clicks through the
  new site are not counted.
- **At go-live:** links already shared point at `peaklabpeptides.com/r/<code>`. If WordPress answers them, its cookie
  is set only on the plain domain: the checkout still applies the $25 there, but the storefront cart does not show it.
  Sending `/r/*` to the storefront (as the other visitor pages) keeps it all in one place.
- **To raise with Devin:** WordPress puts the friend's $25 on at checkout even when the customer has WINTER20 on the
  cart (the code is individual use, so WINTER20 is removed). The storefront does not push it over a chosen code.

**Tested 22 Dec 2026 on the staging copy** with a test code made like the plugin's (deleted after): the link lands on
/welcome with the cookie; $61.63 shows "Add $63.37 more"; $144.29 gets $25 off ($119.29) by itself; dropping to
$110.21 takes it off, back over puts it back; taken off by hand it stays off; link previews get no cookie; a bad code
goes to the shop; an affiliate link is kept and a second one does not replace it.

Also fixed: `api/checkout-confirm` read an undefined `backend`, so every checkout would have bounced back to the cart
as "expired" once the handoff is switched on.

## R17. Tracking and ad tags, copied from live WordPress (storefront done; nothing to install)

Read on live 22 Dec 2026 (pages and plugin settings, read-only). The storefront sends the same tags, in the same
shapes, to the same accounts (`src/lib/tracking.js`, `src/components/SiteScripts.jsx`, the layout's `<head>`):

| Tag (WordPress plugin) | Account | Sent by the storefront |
|---|---|---|
| Google Tag Manager via Stape's loader (GTM Server Side 2.3.12) | GTM-PRTXSTGK on bhs.peaklabpeptides.com; GA4 G-6TR1KE48K4 inside | every page, GA4 page_view on in-app page changes |
| GTM4WP 2.1.2 data layer | same container | login_state, dataLayer_content (customer details when signed in), view_item_list, select_item, view_item, add_to_cart, remove_from_cart, view_cart |
| Stape copies ("_stape") | same | ecomm_pagetype on every page, view_item/select_item/view_item_list/add_to_cart/remove_from_cart/view_cart_stape with cart_state |
| add_to_cart_full | same | made on WordPress by a container script from the product form; sent by the storefront on every add (GA4 and Google Ads add-to-cart tags listen to it) |
| Google for WooCommerce 3.11.1 | Google Ads AW-17759277697 | EU consent default, page_view (cart page with its items), add_to_cart |
| Meta pixel (Insert Headers and Footers) | 1471222031536383 | PageView on every page |
| X Pixel 0.4.3 | rnh44 | page view, content view tw-rnh44-rnm2r, add to cart tw-rnh44-rnm2p |
| Blotout EdgeTag 1.4.3 | ftmzi.peaklabpeptides.com | PageView, ViewContent, a new account's email |
| Omnisend 1.22.13 | brand 696fedfa2938b22c71a04787 | $pageViewed, "viewed product"; its sign-up popups after the age gate (forms, 4 s delay, 14-day snooze, as the WordPress gate script) |
| Jetpack Stats | blog 250470448 | one view per page with WordPress's post id |

Begin checkout, payment and purchase happen on the WordPress checkout, where the same plugins record them.
**Not copied:** the obfuscated script WordPress prints after the Google Ads tag (the payment skimmer), WooCommerce
Analytics (Automattic's store statistics), the WiserReview widget (a review display; the storefront shows reviews
itself), and the X plugin's checkout event (on WordPress).

- `TRACKING=on|dry|off`. A production build defaults to **on**; development defaults to **dry** (the same queues, no
  script loaded, nothing sent). **Set `TRACKING=dry` for Vercel Preview deployments**, or previews send to the
  client's accounts.
- Checked 22 Dec 2026 on the staging copy in dry mode: every event above with the right ids, values and cart state,
  each page counted once; every script address answers (Blotout's loader accepts www.peaklabpeptides.com).

## R18. Blog from WordPress posts (storefront done; nothing to install)

Live WordPress has 3 posts (TB-500, BPC-157, COA guide) at root addresses (`/what-is-tb-500/`), with no cover images
and no blog link in the menu. The storefront now has a blog built from them:

- **Automatic:** `src/lib/wp/posts.js` reads `wp/v2/posts` (public, anonymous; the production guard allows only that
  list query). Anything published in WordPress > Posts appears within 10 minutes; edits too. Read in the background,
  so visitors never wait on WordPress.
- **Safe:** post HTML is never injected. `src/lib/rich-text.js` (ported from Elite Edge) keeps an allow-list of tags
  and checked attributes; scripts, iframes, styles and event handlers are dropped. WordPress links become storefront
  paths (products, COAs, other posts).
- **Pages:** `/blog` (latest article featured, topic filter once there are several categories) and `/blog/<slug>`
  (cover, pinned table of contents, the products the article is about, Verify-your-batch on COA articles, keep
  reading). Without a WordPress cover image, a cover in the label's colours with the matching vial is drawn.
- **Search engines:** title, description, canonical, Open Graph article data, BlogPosting + Breadcrumb JSON-LD, and
  sitemap entries. Old post addresses (`/what-is-tb-500/`, `/research/what-is-bpc-157/`) answer with a permanent
  redirect (308) to `/blog/<slug>`, new posts included.
- Not linked from the header or footer, as on live WordPress (user, 22 Dec 2026): reached from Google, old post links and the articles themselves.

## R19. Refer & Earn and Rewards in the account (storefront done; two companion routes to install)

Read on live 22 Dec 2026 (read-only): the Peak Lab Credit plugin (3.9.1, the client's) adds a "Refer & Earn" tab after
Orders and a Rewards card on the account dashboard. The storefront now shows the same, in its own design:

- **Account > Refer & Earn** (`src/screens/ReferRewards.jsx`): "Give $25. Get $25.", the customer's own code (made on
  first visit, as the plugin's tab does), share link on the storefront (`/r/<code>`), Copy link / Copy code / native
  Share / text / email, the 3 steps and fine print word for word, stats only once a friend has clicked, the last 10
  referrals with masked emails and "Rewarded / Pending".
- **Account > Rewards**: balance, its dollar value, the plugin's line (Rewards expiring within 30 days, else how far
  from the 1,000 minimum, else "Ready to use at checkout"), how to earn, and the history.
- **Dashboard card**: balance, the referral offer with the code, "How it works" and "Your referrals", as WordPress.
- **Data:** our companion plugin, `POST peaklab/v1/me/referral` (new) and `/me/rewards` (existing), which call the
  Peak Lab Credit plugin's own functions. The client's plugin is not changed. Until the companion is installed on live,
  both pages say the details will show here soon.

**Tested 22 Dec 2026 on the staging copy** with Peak Lab Credit copied there unchanged (files read from live, written
only to staging): the test member's code VISTA-5B4, 3,140 Rewards with 640 expiring, one rewarded friend; the friend
link counts a click (3 to 4) and a made-up code goes to the shop. Test data removed afterwards.

**Guest points after signing in on the storefront (added 22 Dec 2026).** A guest order's points are held 7 days under
the billing email (Peak Lab Credit "pending credit") and move into an account at sign-up (`user_register`, which the
storefront's sign-up fires) or at login (`wp_login`, which the storefront's sign-in through NVM does **not** fire). The
companion now runs the plugin's own `plb_migrate_pending_credits()` when the customer's Rewards are read
(`plhc_claim_guest_credit`), under a MySQL `GET_LOCK` per customer, and only when the database itself still lists the
credit as pending. Tested on staging: 500 then 300 pending points moved once each (800, two entries), with two reads
at the same moment. Without that database check the plugin's own step moved the same points again on every read on
staging, because the object cache kept returning the old "pending" list. **For Devin/the client:** the same can
happen on WordPress at each login if live has a persistent object cache; worth checking (their plugin, not changed).

## R20. The shop always shows, even without the store settings (22 Dec 2026)

`peak-lab-six.vercel.app` showed "Store not connected": that Vercel project has no `WOOCOMMERCE_URL` (its cart answers
`connected: false`, its account `mode: offline`). It is not in the Vercel accounts this machine can see.

- **Storefront:** when the live store cannot be read, the catalogue now comes from the saved copy of the same public
  data, `fixtures/catalog/catalog.json` (129 products, 113 sizes; refresh with `node scripts/save-catalog-snapshot.mjs`
  after a live read). The cart then says "Ordering isn't connected on this version of the site yet." "Store not
  connected" shows only if there is no saved copy either.
- **To connect that Vercel project** (owner's account): `WOOCOMMERCE_URL=https://peaklabpeptides.com` shows live
  products and prices. Carts and accounts also need `NVM_BRIDGE_KEY` and `ALLOW_LIVE_SESSIONS=on`, which put real
  carts on the live store; leave those off on a preview. `TRACKING=dry` on previews (R17).

## R21. Affiliate commission tiers (live since 25 Dec 2026)

The storefront's `/affiliates` page advertises 15% on $0-$5,000, 20% on $5,000-$20,000 and 25% above $20,000
in monthly referral sales (`COMMISSION_TIERS` in `src/data/affiliate.js`). Our plugin Peak Lab Affiliates 1.2.0 pays
them: each part of the month's sales earns the rate of its own tier, and canceled or refunded orders do not count.

- The rates and limits are in WordPress: WooCommerce, Affiliate Program, Settings. **The page does not follow them:**
  change `src/data/affiliate.js` and the text in `src/screens/AffiliatePages.jsx` too.
- Commissions made before the update, paid ones and amounts changed by hand are never touched.
- Affiliates with their own rate, or in another group with its own rate ("Pre Migration Rate", 10%), keep that rate.

- Needs AffiliatePress's "Tiered Commission Rate" add-on, "Sales Amount Based". No separate folder for it was
  found in the live plugins directory (read-only listing, 2026-12-25); check that the licence plan includes it.
- Higher rates apply only to referrals after a threshold is passed; earlier ones keep their rate. The page's
  calculator splits sales the same way (an order that crosses a threshold may be paid slightly differently).
- Client decision (2026-12-25): tiers restart every month. Turn **on** "Monthly Reset Tiered Rate"; it is off by
  default, which would count lifetime sales. It resets on the 1st of each calendar month, not every rolling 30 days.
- Per-affiliate or group rates already set may take priority: check them. Test on a staging copy first.
- The WordPress site's own affiliate page, if it still says 15%, needs the same wording.
