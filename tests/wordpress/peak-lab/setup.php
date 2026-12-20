<?php
/**
 * Isolated Peak Lab TEST WordPress: idempotent setup, run by blueprint.json on every start.
 *
 *  1. WooCommerce basics (USD, US store, offline test payment methods, one test shipping zone).
 *  2. NVM Headless Core: bridge key from /peaklab-config/bridge-key.txt (generated locally by
 *     scripts/test-wordpress.mjs), storefront http://localhost:3000, WordPress owns traffic.
 *  3. Once: Peak Lab's real catalogue (fixtures/store-api snapshot of the live Store API) with the
 *     SAME product and variation ids, SKUs, prices, sale prices, stock state and categories, so the
 *     storefront's live catalogue and this test cart agree on every id.
 *
 * Nothing here talks to peaklabpeptides.com.
 */

require_once '/wordpress/wp-load.php';

if (!class_exists('WooCommerce')) {
    echo "WooCommerce is not active\n";
    return;
}

$host = strtolower((string) wp_parse_url(get_option('siteurl'), PHP_URL_HOST));
if (!in_array($host, array('127.0.0.1', 'localhost'), true)) {
    echo "Refusing: not a local test site ($host)\n";
    return;
}

/* 1. WooCommerce basics ------------------------------------------------------------------ */
update_option('woocommerce_currency', 'USD');
update_option('woocommerce_default_country', 'US:SD');
update_option('woocommerce_store_city', 'Sioux Falls');
update_option('woocommerce_calc_taxes', 'no');
update_option('woocommerce_enable_guest_checkout', 'yes');
update_option('woocommerce_enable_signup_and_login_from_checkout', 'yes');
update_option('woocommerce_enable_myaccount_registration', 'yes');
update_option('woocommerce_registration_generate_password', 'no');
update_option('woocommerce_coming_soon', 'no');
update_option('woocommerce_store_pages_only', 'no');
update_option('woocommerce_onboarding_profile', array('completed' => true, 'skipped' => true));
update_option('woocommerce_task_list_hidden', 'yes');
// Offline methods only: no real payment can be taken on the test site.
update_option('woocommerce_cheque_settings', array('enabled' => 'yes', 'title' => 'TEST payment (no money is taken)', 'description' => 'Isolated test site.', 'instructions' => ''));
update_option('woocommerce_cod_settings', array('enabled' => 'no'));
update_option('woocommerce_bacs_settings', array('enabled' => 'no'));

if (!get_option('peaklab_test_shipping_zone')) {
    $zone = new WC_Shipping_Zone();
    $zone->set_zone_name('United States (TEST)');
    $zone->add_location('US', 'country');
    $zone->save();
    $flat = $zone->add_shipping_method('flat_rate');
    update_option("woocommerce_flat_rate_{$flat}_settings", array('title' => 'Standard (TEST)', 'cost' => '10', 'tax_status' => 'none'));
    $free = $zone->add_shipping_method('free_shipping');
    update_option("woocommerce_free_shipping_{$free}_settings", array('title' => 'Free shipping (TEST)', 'requires' => 'min_amount', 'min_amount' => '200'));
    update_option('peaklab_test_shipping_zone', $zone->get_id());
    echo "Shipping zone created\n";
}

/* 2. NVM Headless Core ------------------------------------------------------------------- */
$key = trim((string) @file_get_contents('/peaklab-config/bridge-key.txt'));
if (strlen($key) >= 32) {
    update_option('nvm_bridge_secret', $key, false);
}
update_option('nvm_bridge_enabled', 'yes');
update_option('nvm_bridge_frontend_url', 'http://localhost:3000');
update_option('nvm_bridge_traffic_owner', 'wordpress');
// Pretty permalinks: the Store API and NVM routes are read at /wp-json/.
update_option('permalink_structure', '/%postname%/');
flush_rewrite_rules(false);

/* 3. Catalogue import (once) ------------------------------------------------------------- */
if (get_option('peaklab_test_catalog_imported')) {
    echo "Catalogue already imported\n";
    return;
}

$snapshot = json_decode((string) @file_get_contents('/peaklab-catalog/catalog-snapshot.json'), true);
if (!is_array($snapshot) || empty($snapshot['products'])) {
    echo "No catalogue snapshot mounted at /peaklab-catalog\n";
    return;
}

$money = static function ($prices, $key) {
    if (!isset($prices[$key]) || '' === $prices[$key]) {
        return '';
    }
    $minor = isset($prices['currency_minor_unit']) ? (int) $prices['currency_minor_unit'] : 2;
    return wc_format_decimal(((int) $prices[$key]) / pow(10, $minor), $minor);
};
$stock = static function ($row) {
    if (!empty($row['is_on_backorder'])) {
        return 'onbackorder';
    }
    return empty($row['is_in_stock']) ? 'outofstock' : 'instock';
};
$set_prices = static function ($product, $prices) use ($money) {
    $regular = $money($prices, 'regular_price');
    $sale = $money($prices, 'sale_price');
    $product->set_regular_price($regular);
    $product->set_sale_price('' !== $sale && (float) $sale < (float) $regular ? $sale : '');
};
$set_sku = static function ($product, $sku) {
    if ('' === (string) $sku) {
        return;
    }
    try {
        $product->set_sku($sku);
    } catch (Exception $e) {
        echo "  SKU skipped ($sku): {$e->getMessage()}\n";
    }
};

$category_ids = static function ($categories) {
    $ids = array();
    foreach ((array) $categories as $cat) {
        $term = get_term_by('slug', $cat['slug'], 'product_cat');
        if (!$term) {
            $made = wp_insert_term($cat['name'], 'product_cat', array('slug' => $cat['slug']));
            $ids[] = is_wp_error($made) ? 0 : (int) $made['term_id'];
        } else {
            $ids[] = (int) $term->term_id;
        }
    }
    return array_filter($ids);
};

$variations_by_id = array();
foreach ((array) $snapshot['variations'] as $row) {
    $variations_by_id[(int) $row['id']] = $row;
}

$made_products = 0;
$made_variations = 0;
foreach ($snapshot['products'] as $row) {
    $id = (int) $row['id'];
    if (get_post($id)) {
        continue;
    }
    $post_id = wp_insert_post(array(
        'import_id'    => $id,
        'post_type'    => 'product',
        'post_status'  => 'publish',
        'post_title'   => wp_strip_all_tags(html_entity_decode($row['name'], ENT_QUOTES)),
        'post_name'    => $row['slug'],
        'post_content' => (string) ($row['description'] ?? ''),
        'post_excerpt' => (string) ($row['short_description'] ?? ''),
    ), true);
    if (is_wp_error($post_id) || $post_id !== $id) {
        echo "  product $id not created with its id\n";
        continue;
    }
    $type = 'variable' === $row['type'] ? 'variable' : 'simple';
    wp_set_object_terms($post_id, $type, 'product_type');
    $product = wc_get_product($post_id);
    $set_sku($product, $row['sku'] ?? '');
    $product->set_category_ids($category_ids($row['categories'] ?? array()));
    $product->set_stock_status($stock($row));

    if ('variable' === $type) {
        $attributes = array();
        foreach ((array) $row['attributes'] as $index => $attr) {
            $attribute = new WC_Product_Attribute();
            $attribute->set_name($attr['name']);
            $attribute->set_options(array_map(static fn ($t) => $t['name'], (array) $attr['terms']));
            $attribute->set_position($index);
            $attribute->set_visible(true);
            $attribute->set_variation(!empty($attr['has_variations']));
            $attributes[] = $attribute;
        }
        $product->set_attributes($attributes);
    } else {
        $set_prices($product, $row['prices']);
    }
    $product->save();
    $made_products++;

    if ('variable' !== $type) {
        continue;
    }
    foreach ((array) $row['variations'] as $ref) {
        $vid = (int) $ref['id'];
        $vrow = $variations_by_id[$vid] ?? null;
        if (!$vrow || get_post($vid)) {
            continue;
        }
        $made = wp_insert_post(array(
            'import_id'   => $vid,
            'post_type'   => 'product_variation',
            'post_status' => 'publish',
            'post_parent' => $post_id,
            'post_title'  => $product->get_name(),
        ), true);
        if (is_wp_error($made) || $made !== $vid) {
            echo "  variation $vid not created with its id\n";
            continue;
        }
        $variation = wc_get_product($vid);
        $values = array();
        foreach ((array) $ref['attributes'] as $pair) {
            $values[sanitize_title($pair['name'])] = $pair['value'];
        }
        $variation->set_attributes($values);
        $set_sku($variation, $vrow['sku'] ?? '');
        $set_prices($variation, $vrow['prices']);
        $variation->set_stock_status($stock($vrow));
        $variation->save();
        $made_variations++;
    }
    WC_Product_Variable::sync($post_id);
}

update_option('peaklab_test_catalog_imported', gmdate('c'));
echo "Imported $made_products products and $made_variations variations\n";
