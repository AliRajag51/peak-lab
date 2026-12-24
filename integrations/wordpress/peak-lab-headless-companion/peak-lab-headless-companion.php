<?php
/**
 * Plugin Name: Peak Lab Headless Companion
 * Description: Read-only REST routes the headless storefront needs for COA batches and Rewards balances.
 * Version:     1.2.2
 * Requires PHP: 8.0
 *
 * ---------------------------------------------------------------------------
 * STATUS: installed on the live store on 22 Dec 2026 on the owner's word, after
 * testing on the staging copy. See docs/production-requirements.md.
 * ---------------------------------------------------------------------------
 *
 * Design rules
 *  - Read-only: no INSERT/UPDATE/DELETE, no option writes except a short
 *    transient cache, no emails, no sessions, no cart activity.
 *  - Server to server only: reuses NVM Headless Core's own permission check
 *    (X-NVM-Bridge-Key, with its throttle) and its customer-session resolver,
 *    so no new credential or auth scheme is introduced.
 *  - Inert without NVM Headless Core: if the class is missing, no route is
 *    registered.
 *  - Cheap: one indexed SELECT (cached 30 s) for batches; one user-meta read
 *    for a balance.
 *
 * Routes (namespace peaklab/v1, POST like every NVM route)
 *  POST /batches       -> { batches: [ {batch_number, compound_code, product_name,
 *                            test_date, lab_name, lab_location, purity_result,
 *                            coa_file_url, is_active} ] }
 *  POST /me/rewards    { auth } -> { points, dollars, min_redeem, points_rate,
 *                            next_expiry, entries: [...] }
 *  POST /me/membership { auth } -> { member, memberships: [ {id, plan, slug,
 *                            status, start, end, can_cancel, can_renew,
 *                            renew_product} ] }   (WooCommerce Memberships)
 *  POST /me/membership/cancel { auth, id } -> the same answer, after the
 *                            plugin's own cancel_membership() (the same as the
 *                            Cancel button in My Account > Manage Membership)
 *  POST /me/staff      { auth } -> { administrator }   (for what only administrators see on the storefront)
 *
 * Member prices in the storefront cart (R13): the theme gives a signed-in member
 * 20% off through plp_is_active_member(), which reads the logged-in user. The
 * storefront's cart requests carry a signed Cart-Token instead, which names the
 * same customer, so for those requests the same 20% is applied here once.
 *
 * Order Origin (1.1.0): the one thing written, on a new order only, through
 * WooCommerce's own order attribution. See plhc_order_origin().
 */

if (!defined('ABSPATH')) {
    exit;
}

/*
 * Order Origin. NVM Headless Core stops WooCommerce's own source script while the storefront owns the traffic, unless
 * a consent cookie Peak Lab does not have is present, so every order came out as "Unknown". The storefront keeps the
 * shopper's last outside source (src/lib/attribution.js) in the pl_attr cookie, shared across peaklabpeptides.com;
 * a shopper without one came directly. It is handed to WooCommerce, which saves its usual fields.
 * After NVM (5), before WooCommerce (10), which skips an order that already has a source. Never stops an order.
 */
add_action('woocommerce_checkout_order_created', 'plhc_order_origin', 6);

function plhc_order_origin($order)
{
    try {
        if (!$order instanceof WC_Order || !class_exists('NVM_Headless_Bridge') || !NVM_Headless_Bridge::nextjs_owns_traffic()) {
            return;
        }
        if ('1' === (string) ($_SERVER['HTTP_SEC_GPC'] ?? '')) {
            return; // Global Privacy Control: not recorded, as on the storefront.
        }
        $class = '\\Automattic\\WooCommerce\\Internal\\Orders\\OrderAttributionController';
        if ('yes' !== get_option('woocommerce_feature_order_attribution_enabled', 'yes') || !class_exists($class)) {
            return;
        }
        $controller = wc_get_container()->get($class);
        if ($controller->has_attribution($order)) {
            return;
        }
        $raw = $_COOKIE['pl_attr'] ?? '';
        $fields = array_replace(
            array_fill_keys($controller->get_field_names(), '(none)'),
            plhc_origin_fields(is_string($raw) ? $raw : ''),
            array('user_agent' => sanitize_text_field(wp_unslash((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''))))
        );
        do_action('woocommerce_order_save_attribution_data', $order, $fields);
    } catch (\Throwable $e) {
        if (function_exists('wc_get_logger')) {
            wc_get_logger()->warning('Order origin not recorded: ' . $e->getMessage(), array('source' => 'peak-lab-headless-companion'));
        }
    }
}

/** The pl_attr cookie as WooCommerce's fields; a missing or damaged one is a direct visit. */
function plhc_origin_fields(string $raw): array
{
    $direct = array('source_type' => 'typein', 'utm_source' => '(direct)');
    if ('' === $raw || strlen($raw) > 2400 || !preg_match('/\A[A-Za-z0-9_-]+\z/', $raw)) {
        return $direct;
    }
    $json = base64_decode(strtr($raw, '-_', '+/') . str_repeat('=', (4 - strlen($raw) % 4) % 4), true);
    $data = is_string($json) ? json_decode($json, true, 4) : null;
    $last = is_array($data) && 1 === ($data['v'] ?? null) ? ($data['l'] ?? $data['f'] ?? null) : null;
    if (!is_array($last) || !in_array($last['t'] ?? '', array('utm', 'organic', 'referral'), true) || !is_string($last['s'] ?? null) || '' === $last['s']) {
        return $direct;
    }
    $fields = array('source_type' => $last['t']);
    $names = array('s' => 'utm_source', 'm' => 'utm_medium', 'c' => 'utm_campaign', 'n' => 'utm_content', 'k' => 'utm_term', 'i' => 'utm_id');
    foreach ($names as $key => $name) {
        if (isset($last[$key]) && is_string($last[$key]) && '' !== $last[$key]) {
            $fields[$name] = substr(sanitize_text_field($last[$key]), 0, 120);
        }
    }
    if (is_string($last['r'] ?? null) && preg_match('/\A[a-z0-9.-]{3,120}\z/i', $last['r'])) {
        $fields['referrer'] = 'https://' . $last['r'] . '/';
    }
    if (is_string($last['p'] ?? null) && str_starts_with($last['p'], '/')) {
        $fields['session_entry'] = esc_url_raw('https://www.peaklabpeptides.com' . $last['p']);
    }
    return $fields;
}

/*
 * A guest's storefront cart survives checkout (1.2.0; Devin, 23 Dec 2026: "the items in the cart are lost").
 * A browser can be signed out on the storefront and still signed in to WordPress, or sign in on the checkout page.
 * WooCommerce then moves the guest's cart into that account and deletes the guest's own row, which is the one the
 * storefront holds: going back showed an empty cart. The guest's row is written again with the cart it had, and is
 * emptied when the account's cart is (an order was placed), so nothing already bought comes back.
 */
add_action('woocommerce_guest_session_to_user_id', 'plhc_keep_guest_cart', 10, 2);
add_action('woocommerce_cart_emptied', 'plhc_empty_guest_cart');

function plhc_guest_cart_cache($guest): void
{
    if (class_exists('WC_Cache_Helper') && defined('WC_SESSION_CACHE_GROUP')) {
        wp_cache_delete(WC_Cache_Helper::get_cache_prefix(WC_SESSION_CACHE_GROUP) . $guest, WC_SESSION_CACHE_GROUP);
    }
}

function plhc_keep_guest_cart($guest, $user): void
{
    global $wpdb;
    $guest = (string) $guest;
    $user = (string) $user;
    // Guest ids are WooCommerce's own random "t_..." ids; an account's id is a number and is never copied to.
    if ('' === $guest || ctype_digit($guest) || !ctype_digit($user)) {
        return;
    }
    $table = $wpdb->prefix . 'woocommerce_sessions';
    $row = $wpdb->get_var($wpdb->prepare("SELECT session_value FROM {$table} WHERE session_key = %s", $user));
    $data = $row ? maybe_unserialize($row) : null;
    if (!is_array($data) || empty($data['cart']) || !maybe_unserialize($data['cart'])) {
        return;
    }
    $wpdb->query($wpdb->prepare(
        "INSERT IGNORE INTO {$table} (session_key, session_value, session_expiry) VALUES (%s, %s, %d)",
        $guest,
        $row,
        time() + 2 * DAY_IN_SECONDS
    ));
    plhc_guest_cart_cache($guest);
    set_transient('plhc_guest_cart_' . $user, $guest, 2 * DAY_IN_SECONDS);
}

function plhc_empty_guest_cart(): void
{
    $user = function_exists('WC') && WC()->session ? (string) WC()->session->get_customer_id() : '';
    if (!ctype_digit($user) || (int) $user < 1) {
        return;
    }
    $guest = (string) get_transient('plhc_guest_cart_' . $user);
    if ('' === $guest || ctype_digit($guest)) {
        return;
    }
    global $wpdb;
    $wpdb->delete($wpdb->prefix . 'woocommerce_sessions', array('session_key' => $guest));
    plhc_guest_cart_cache($guest);
    delete_transient('plhc_guest_cart_' . $user);
}

add_action('rest_api_init', static function () {
    if (!class_exists('NVM_Headless_Bridge')) {
        return; // Inert without the bridge: no unauthenticated surface.
    }

    $permission = array('NVM_Headless_Bridge', 'rest_permission');

    register_rest_route('peaklab/v1', '/batches', array(
        'methods'             => 'POST',
        'callback'            => 'plhc_rest_batches',
        'permission_callback' => $permission,
    ));

    register_rest_route('peaklab/v1', '/me/rewards', array(
        'methods'             => 'POST',
        'callback'            => 'plhc_rest_my_rewards',
        'permission_callback' => $permission,
    ));

    register_rest_route('peaklab/v1', '/me/membership', array(
        'methods'             => 'POST',
        'callback'            => 'plhc_rest_my_membership',
        'permission_callback' => $permission,
    ));

    register_rest_route('peaklab/v1', '/me/membership/cancel', array(
        'methods'             => 'POST',
        'callback'            => 'plhc_rest_cancel_membership',
        'permission_callback' => $permission,
    ));

    register_rest_route('peaklab/v1', '/me/referral', array(
        'methods'             => 'POST',
        'callback'            => 'plhc_rest_my_referral',
        'permission_callback' => $permission,
    ));

    register_rest_route('peaklab/v1', '/me/staff', array(
        'methods'             => 'POST',
        'callback'            => 'plhc_rest_my_staff',
        'permission_callback' => $permission,
    ));

    register_rest_route('peaklab/v1', '/referral-visit', array(
        'methods'             => 'POST',
        'callback'            => 'plhc_rest_referral_visit',
        'permission_callback' => $permission,
    ));
});

/** Whether the signed-in person is an administrator. Nothing else about their account is given out. */
function plhc_rest_my_staff(WP_REST_Request $request)
{
    $user_id = NVM_Headless_Bridge::affiliate_user($request);
    if (is_wp_error($user_id)) {
        return $user_id;
    }
    return array('administrator' => user_can((int) $user_id, 'manage_options'));
}

/**
 * The signed-in customer's "Refer & Earn" tab, as the Peak Lab Credit plugin builds it
 * (plb_referral_render_account_tab): their code (made on first visit, as the tab does), the offer's
 * figures, their stats and their last 10 referrals with masked emails. Read through the plugin's own
 * functions; the plugin itself is not changed.
 */
function plhc_rest_my_referral(WP_REST_Request $request)
{
    $user_id = NVM_Headless_Bridge::affiliate_user($request);
    if (is_wp_error($user_id)) {
        return $user_id;
    }
    if (!function_exists('plb_get_or_create_referral_code') || !function_exists('plb_referral_get_stats')) {
        return new WP_Error('plhc_unavailable', 'Referrals are unavailable.', array('status' => 503));
    }
    if (function_exists('plb_referral_enabled') && !plb_referral_enabled()) {
        return array('enabled' => false);
    }
    $row = plb_get_or_create_referral_code((int) $user_id);
    if (!$row || empty($row->code_display)) {
        return new WP_Error('plhc_referral_code', "Your referral code couldn't be loaded just now. Please refresh the page.", array('status' => 503));
    }

    $reward = defined('PLB_REFERRER_REWARD') ? (int) PLB_REFERRER_REWARD : 2500;
    $rate   = defined('PLB_POINTS_RATE') ? (int) PLB_POINTS_RATE : 100;

    $recent = array();
    if (function_exists('plb_referrals_table')) {
        global $wpdb;
        $rows = $wpdb->get_results($wpdb->prepare(
            'SELECT referee_email, status, created_at, converted_at FROM ' . plb_referrals_table() .
            " WHERE referrer_user_id = %d AND status <> 'voided' ORDER BY id DESC LIMIT 10",
            (int) $user_id
        ));
        foreach ((array) $rows as $r) {
            $when = $r->converted_at ? $r->converted_at : $r->created_at;
            $recent[] = array(
                'friend' => function_exists('plb_referral_mask_email') ? plb_referral_mask_email($r->referee_email) : '•••',
                'status' => function_exists('plb_referral_public_status_label') ? plb_referral_public_status_label($r->status) : 'Pending',
                'date'   => $when ? gmdate('c', strtotime($when . ' UTC')) : null,
            );
        }
    }

    return array(
        'enabled'     => true,
        'code'        => (string) $row->code_display,
        'discount'    => defined('PLB_REFEREE_DISCOUNT') ? (int) PLB_REFEREE_DISCOUNT : 25,
        'minimum'     => defined('PLB_REFERRAL_MIN_SUBTOTAL') ? (int) PLB_REFERRAL_MIN_SUBTOTAL : 125,
        'reward'      => $reward,
        'worth'       => (int) round($reward / max(1, $rate)),
        'expiry_days' => defined('PLB_EXPIRY_DAYS') ? (int) PLB_EXPIRY_DAYS : 90,
        'terms_url'   => function_exists('plb_referral_terms_url') ? (string) plb_referral_terms_url() : '',
        'stats'       => plb_referral_get_stats((int) $user_id),
        'recent'      => $recent,
    );
}

/**
 * A friend's link (/r/<code>) opened on the storefront: the same answer and the same counting as the Peak Lab
 * Credit plugin's own /r/ route (plb_referral_handle_route), which the storefront stands in for. Only active codes
 * are valid; a real visit adds a click, a link preview is logged as a bot. The storefront sets the cookie itself.
 */
function plhc_rest_referral_visit(WP_REST_Request $request)
{
    if (!function_exists('plb_referral_row_by_code')) {
        return new WP_Error('plhc_unavailable', 'Referrals are unavailable.', array('status' => 503));
    }
    $code = strtolower(trim((string) $request->get_param('code')));
    if (!preg_match('/^[a-z0-9-]{3,32}$/', $code)) {
        return array('valid' => false);
    }
    $row = plb_referral_row_by_code($code, true); // active codes only
    if (!$row) {
        return array('valid' => false);
    }
    $bot = (bool) $request->get_param('bot');
    if (function_exists('plb_referral_log_analytics_event')) {
        plb_referral_log_analytics_event('click', (int) $row->id, null, $bot);
    }
    if (!$bot && function_exists('plb_referral_codes_table')) {
        global $wpdb;
        $wpdb->query($wpdb->prepare('UPDATE ' . plb_referral_codes_table() . ' SET clicks = clicks + 1 WHERE id = %d', (int) $row->id));
    }
    return array('valid' => true, 'code' => strtolower((string) (isset($row->code) ? $row->code : $code)));
}

/** The signed-in customer's memberships, newest first. The customer comes from the NVM session (`auth`). */
function plhc_memberships_of(int $user_id): array
{
    $out = array();
    foreach ((array) wc_memberships_get_user_memberships($user_id) as $membership) {
        $plan = $membership->get_plan();
        if (!$plan) {
            continue;
        }
        $renew = method_exists($membership, 'get_product_for_renewal') ? $membership->get_product_for_renewal() : null;
        $out[] = array(
            'id'            => (int) $membership->get_id(),
            'plan'          => $plan->get_name(),
            'slug'          => $plan->get_slug(),
            'status'        => (string) $membership->get_status(),
            'start'         => $membership->get_start_date('c') ?: null,
            'end'           => $membership->has_end_date() ? $membership->get_end_date('c') : null,
            'cancelled'     => $membership->is_cancelled() ? ($membership->get_cancelled_date('c') ?: null) : null,
            'can_cancel'    => (bool) $membership->can_be_cancelled(),
            'can_renew'     => (bool) $membership->can_be_renewed(),
            'renew_product' => $renew instanceof WC_Product ? $renew->get_slug() : null,
        );
    }
    usort($out, static fn (array $a, array $b): int => strcmp((string) $b['start'], (string) $a['start']));
    return $out;
}

function plhc_membership_answer(int $user_id)
{
    $memberships = plhc_memberships_of($user_id);
    $response    = rest_ensure_response(array(
        'member'      => (bool) wc_memberships_is_user_active_member($user_id),
        'memberships' => $memberships,
    ));
    $response->header('Cache-Control', 'private, no-store');
    return $response;
}

function plhc_rest_my_membership(WP_REST_Request $request)
{
    $user_id = NVM_Headless_Bridge::affiliate_user($request);
    if (is_wp_error($user_id)) {
        return $user_id;
    }
    if (!function_exists('wc_memberships_get_user_memberships')) {
        return new WP_Error('plhc_unavailable', 'Memberships are unavailable.', array('status' => 503));
    }
    return plhc_membership_answer((int) $user_id);
}

/** Cancels one of the customer's own memberships, only when the plugin itself allows it. */
function plhc_rest_cancel_membership(WP_REST_Request $request)
{
    $user_id = NVM_Headless_Bridge::affiliate_user($request);
    if (is_wp_error($user_id)) {
        return $user_id;
    }
    if (!function_exists('wc_memberships_get_user_membership')) {
        return new WP_Error('plhc_unavailable', 'Memberships are unavailable.', array('status' => 503));
    }
    $membership = wc_memberships_get_user_membership((int) $request->get_param('id'));
    if (!$membership || (int) $membership->get_user_id() !== (int) $user_id) {
        return new WP_Error('plhc_not_found', 'That membership could not be found.', array('status' => 404));
    }
    if (!$membership->can_be_cancelled()) {
        return new WP_Error('plhc_cannot_cancel', 'This membership cannot be cancelled.', array('status' => 409));
    }
    $membership->cancel_membership(__('Cancelled by the customer on the storefront.', 'peak-lab'));
    return plhc_membership_answer((int) $user_id);
}

/**
 * R13: member prices for the storefront's cart. A Store API request with a Cart-Token belongs to the customer the
 * signed token names; when that customer is an active member and the theme has not applied the 20% in this
 * request (it reads the logged-in user, and there is none), apply it once, the way the theme does.
 */
function plhc_cart_customer_is_member(): bool
{
    if (!function_exists('WC') || !WC()->session || !function_exists('wc_memberships_is_user_active_member')) {
        return false;
    }
    $customer = (string) WC()->session->get_customer_id();
    return ctype_digit($customer) && (int) $customer > 0 && !is_user_logged_in()
        && wc_memberships_is_user_active_member((int) $customer);
}

add_action('woocommerce_before_calculate_totals', static function ($cart) {
    if (!empty($GLOBALS['plp_cart_prices_applied']) || !function_exists('plp_cart_has_membership')) {
        return; // the theme already applied it, or the theme's member pricing is not there
    }
    if (!WC()->is_rest_api_request() || !plhc_cart_customer_is_member()) {
        return;
    }
    $GLOBALS['plp_cart_prices_applied'] = true;
    $plans = array('monthly-membership', 'yearly-membership-2-months-free', 'lifetime-membership');
    foreach ($cart->get_cart() as $item) {
        $product = $item['data'];
        if (in_array($product->get_slug(), $plans, true)) {
            continue;
        }
        $price = (float) $product->get_price();
        if ($price > 0) {
            $product->set_price($price * 0.80);
        }
    }
}, 6);

/** Every batch record from the Batch Verification plugin's table. Read-only. */
function plhc_rest_batches(WP_REST_Request $request)
{
    $cached = get_transient('plhc_batches_v1');
    if (is_array($cached)) {
        return rest_ensure_response(array('batches' => $cached, 'cached' => true));
    }

    global $wpdb;
    $table = $wpdb->prefix . 'pl_batches';
    // Table name cannot be a placeholder; it is built from $wpdb->prefix only.
    $exists = $wpdb->get_var($wpdb->prepare('SHOW TABLES LIKE %s', $table));
    if ($exists !== $table) {
        return new WP_Error('plhc_unavailable', 'Batch records are unavailable.', array('status' => 503));
    }

    $rows = $wpdb->get_results(
        "SELECT batch_number, compound_code, product_name, test_date, lab_name, lab_location,
                purity_result, coa_file_url, is_active
           FROM {$table}
          ORDER BY test_date DESC, id DESC
          LIMIT 2000",
        ARRAY_A
    );

    $batches = array_map(static function (array $row): array {
        return array(
            'batch_number'  => (string) $row['batch_number'],
            'compound_code' => strtoupper((string) $row['compound_code']),
            'product_name'  => (string) $row['product_name'],
            'test_date'     => (string) $row['test_date'],
            'lab_name'      => (string) $row['lab_name'],
            'lab_location'  => (string) $row['lab_location'],
            'purity_result' => (string) $row['purity_result'],
            'coa_file_url'  => esc_url_raw((string) $row['coa_file_url']),
            'is_active'     => (int) $row['is_active'] === 1,
        );
    }, is_array($rows) ? $rows : array());

    set_transient('plhc_batches_v1', $batches, 30); // short, so a new certificate shows at once

    return rest_ensure_response(array('batches' => $batches, 'cached' => false));
}

/**
 * The signed-in customer's Peak Lab Rewards balance. The customer comes from
 * the NVM session (`auth`), never from a caller-supplied user id.
 */
/**
 * Guest-order points (Peak Lab Credit's "pending credit", held 7 days under the billing email) move into the
 * customer's account. On WordPress this happens at sign-up (user_register) and at login (wp_login); the storefront's
 * sign-up fires user_register, but its sign-in (NVM, wp_authenticate) does not fire wp_login, so it is run here, with
 * the plugin's own plb_migrate_pending_credits(), when the customer's Rewards are read. A per-customer lock keeps two
 * requests at once from moving the same points twice (the plugin's step has no lock of its own).
 */
function plhc_claim_guest_credit($user_id)
{
    if (!function_exists('plb_migrate_pending_credits') || $user_id <= 0) {
        return;
    }
    $user = get_userdata($user_id);
    if (!$user || !$user->user_email) {
        return;
    }
    // A MySQL named lock, held by this request's own database connection: a second request for the same
    // customer waits (up to 10 s) and then finds the points already moved. (add_option is not atomic.)
    global $wpdb;
    $lock = 'plhc_claim_' . $user_id;
    if ((int) $wpdb->get_var($wpdb->prepare('SELECT GET_LOCK(%s, 10)', $lock)) !== 1) {
        return; // could not get the lock: leave the points pending for the next read
    }
    try {
        // Straight from the database, not the object cache: a cached query can still list credits that were
        // already moved, and the plugin's step would move them again (seen on staging, 22 Dec 2026).
        $pending = defined('PLB_GUEST_CPT') ? $wpdb->get_col($wpdb->prepare(
            "SELECT e.post_id FROM {$wpdb->postmeta} e
             JOIN {$wpdb->postmeta} s ON s.post_id = e.post_id AND s.meta_key = '_plb_guest_status' AND s.meta_value = 'pending'
             JOIN {$wpdb->posts} p ON p.ID = e.post_id AND p.post_type = %s AND p.post_status = 'publish'
             WHERE e.meta_key = '_plb_guest_email' AND e.meta_value = %s",
            PLB_GUEST_CPT,
            $user->user_email
        )) : array();
        if (!$pending) {
            return;
        }
        foreach ($pending as $post_id) {
            clean_post_cache((int) $post_id); // the post and its meta, and the cached post queries
        }
        plb_migrate_pending_credits($user->user_email, $user_id);
    } finally {
        $wpdb->query($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $lock));
    }
}

function plhc_rest_my_rewards(WP_REST_Request $request)
{
    $user_id = NVM_Headless_Bridge::affiliate_user($request); // public wrapper of require_user()
    if (is_wp_error($user_id)) {
        return $user_id;
    }

    if (!function_exists('plb_get_available_balance') || !function_exists('plb_ledger_get_raw')) {
        return new WP_Error('plhc_unavailable', 'Rewards are unavailable.', array('status' => 503));
    }

    // Points a guest order earned under this email move into the account first, as WordPress does at login.
    plhc_claim_guest_credit((int) $user_id);
    // the ledger as the database has it now, not an older cached copy
    wp_cache_delete((int) $user_id, 'user_meta');

    $now     = current_time('timestamp');
    $points  = (int) plb_get_available_balance($user_id);
    $entries = array();
    $next    = null;

    foreach (plb_ledger_get_raw($user_id) as $entry) {
        if (!is_array($entry)) {
            continue;
        }
        $remaining = max(0, (float) ($entry['amount'] ?? 0) - (float) ($entry['used'] ?? 0));
        $expires   = (int) ($entry['expires_at'] ?? 0);
        $active    = ($entry['status'] ?? '') === 'active' && $expires >= $now;
        if ($active && $remaining > 0 && ($next === null || $expires < $next)) {
            $next = $expires;
        }
        $entries[] = array(
            'points'     => (int) round((float) ($entry['amount'] ?? 0)),
            'remaining'  => (int) round($remaining),
            'earned_at'  => (int) ($entry['earned_at'] ?? 0),
            'expires_at' => $expires,
            'order_id'   => (int) ($entry['order_id'] ?? 0),
            'status'     => $active ? 'active' : (string) ($entry['status'] ?? 'expired'),
        );
    }

    $rate = defined('PLB_POINTS_RATE') ? (int) PLB_POINTS_RATE : 100;

    $response = rest_ensure_response(array(
        'points'      => $points,
        'dollars'     => round($points / max(1, $rate), 2),
        'points_rate' => $rate,
        'min_redeem'  => defined('PLB_MIN_REDEEM') ? (int) PLB_MIN_REDEEM : 1000,
        'next_expiry' => $next,
        'entries'     => array_slice(array_reverse($entries), 0, 100),
    ));
    $response->header('Cache-Control', 'private, no-store');
    return $response;
}
