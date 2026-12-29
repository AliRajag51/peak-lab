<?php
/**
 * Plugin Name: Peak Lab Storefront Skin
 * Description: WordPress's checkout, thank-you and affiliate pages in the new storefront's design (header, colours, forms). Only the look changes.
 * Version: 1.0.8
 * Requires Plugins: woocommerce
 *
 * Switch: option peak_lab_skin_mode = off (default, nothing changes) | preview (only browsers that opened a page with
 * ?pl-skin-preview=1) | on (everyone). Emergency off: define( 'PEAK_LAB_SKIN', false ); in wp-config.php.
 * Ported from StrikePoint's checkout skin and storefront header (22 Dec 2026).
 */
if (!defined('ABSPATH')) { exit; }

require_once __DIR__ . '/peak-lab-checkout-skin.php';
require_once __DIR__ . '/peak-lab-storefront-header.php';
require_once __DIR__ . '/peak-lab-shipping-details.php';
require_once __DIR__ . '/peak-lab-address-box.php';
require_once __DIR__ . '/peak-lab-checkout-errors.php';
require_once __DIR__ . '/peak-lab-storefront-redirect.php';
require_once __DIR__ . '/peak-lab-cart-cache.php';
require_once __DIR__ . '/peak-lab-fast-checkout.php';
