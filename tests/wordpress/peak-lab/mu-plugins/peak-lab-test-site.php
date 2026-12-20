<?php
/**
 * Plugin Name: Peak Lab — isolated TEST site guard
 * Description: Local test WordPress only (WordPress Playground on 127.0.0.1). Accepts the
 *              storefront's localhost handoff, sends no email (logs it instead) and marks
 *              every admin page as TEST. Does nothing on any other host.
 *
 * Never install on peaklabpeptides.com. It refuses to act unless the site runs on
 * localhost / 127.0.0.1.
 */

if (!defined('ABSPATH')) {
    exit;
}

$peaklab_test_host = strtolower((string) wp_parse_url(get_option('siteurl', ''), PHP_URL_HOST));
if (!in_array($peaklab_test_host, array('127.0.0.1', 'localhost'), true)) {
    return;
}

// NVM Headless Core: accept checkout handoffs started by http://localhost:3000.
if (!defined('NVM_BRIDGE_DEV_ORIGINS')) {
    define('NVM_BRIDGE_DEV_ORIGINS', true);
}

// No email ever leaves the test site: it is written to wp-content/test-mail.log.
add_filter('pre_wp_mail', static function ($short, $atts) {
    $line = sprintf(
        "[%s] to=%s subject=%s\n%s\n----\n",
        gmdate('c'),
        is_array($atts['to']) ? implode(',', $atts['to']) : (string) $atts['to'],
        (string) $atts['subject'],
        wp_strip_all_tags((string) $atts['message'])
    );
    @file_put_contents(WP_CONTENT_DIR . '/test-mail.log', $line, FILE_APPEND);
    return true;
}, 10, 2);

add_action('admin_notices', static function () {
    echo '<div class="notice notice-warning"><p><strong>TEST SITE</strong> — isolated Peak Lab test WordPress. Not the live store. Emails go to wp-content/test-mail.log.</p></div>';
});

// Playground stores data in SQLite, which has no MySQL `BINARY` operator. NVM Headless Core
// claims single-use handoff/auth codes with "... AND BINARY option_value = %s"; on SQLite that
// query fails and every code looks expired. SQLite compares text byte for byte already, so the
// keyword is dropped here, for this test site only. Production (MySQL) is unaffected.
add_filter('query', static function ($sql) {
    if (is_string($sql) && false !== strpos($sql, 'BINARY option_value')) {
        return str_replace('AND BINARY option_value =', 'AND option_value =', $sql);
    }
    return $sql;
});
