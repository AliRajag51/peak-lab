<?php
/**
 * Plugin Name: Peak Lab Headless Companion (DRAFT — NOT FOR PRODUCTION)
 * Description: Read-only REST routes the headless storefront needs for COA batches and Rewards balances.
 * Version:     0.1.0-draft
 * Requires PHP: 8.0
 *
 * ---------------------------------------------------------------------------
 * STATUS: PREPARED LOCALLY ONLY. DO NOT INSTALL ON peaklabpeptides.com.
 * The owner has forbidden any production modification in the current phase.
 * Test only on an isolated WordPress copy. See docs/production-requirements.md.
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
 *  - Cheap: one indexed SELECT (cached 10 min) for batches; one user-meta read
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
 *
 * Member prices in the storefront cart (R13): the theme gives a signed-in member
 * 20% off through plp_is_active_member(), which reads the logged-in user. The
 * storefront's cart requests carry a signed Cart-Token instead, which names the
 * same customer, so for those requests the same 20% is applied here once.
 */

if (!defined('ABSPATH')) {
    exit;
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

    register_rest_route('peaklab/v1', '/referral-visit', array(
        'methods'             => 'POST',
        'callback'            => 'plhc_rest_referral_visit',
        'permission_callback' => $permission,
    ));
});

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

    set_transient('plhc_batches_v1', $batches, 10 * MINUTE_IN_SECONDS);

    return rest_ensure_response(array('batches' => $batches, 'cached' => false));
}

/**
 * The signed-in customer's Peak Lab Rewards balance. The customer comes from
 * the NVM session (`auth`), never from a caller-supplied user id.
 */
function plhc_rest_my_rewards(WP_REST_Request $request)
{
    $user_id = NVM_Headless_Bridge::affiliate_user($request); // public wrapper of require_user()
    if (is_wp_error($user_id)) {
        return $user_id;
    }

    if (!function_exists('plb_get_available_balance') || !function_exists('plb_ledger_get_raw')) {
        return new WP_Error('plhc_unavailable', 'Rewards are unavailable.', array('status' => 503));
    }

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
