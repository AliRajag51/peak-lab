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
});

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
