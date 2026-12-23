<?php
/**
 * Peak Lab: one address on the checkout, called "Shipping Details" (client, 24 Dec 2026: no billing details until card
 * payments are back).
 *
 * The form keeps WooCommerce's own billing_* fields underneath, so address autofill, validation, the email, tracking and
 * every plugin that reads them work as before. WooCommerce itself copies that one address to the order as the shipping
 * address and the billing address, exactly as it always did when "Ship to a different address?" was not ticked.
 *
 * Switch: option pl_shipping_details = on (default), off (WooCommerce's normal form again), or preview (only for a browser
 * with the cookie pl_shipping_preview=1).
 */

defined('ABSPATH') || exit;

if (!function_exists('pl_shipping_details_on')) {
	function pl_shipping_details_on() {
		$switch = get_option('pl_shipping_details', 'on');
		return 'on' === $switch || ('preview' === $switch && isset($_COOKIE['pl_shipping_preview']));
	}
}

/* The heading: only while WooCommerce prints this form. */
if (!function_exists('pl_shipping_details_heading')) {
	function pl_shipping_details_heading($text, $original = '') {
		return in_array($original, array('Billing details', 'Billing &amp; Shipping'), true) ? 'Shipping Details' : $text;
	}
}
add_action(
	'woocommerce_checkout_billing',
	function () {
		if (pl_shipping_details_on()) {
			add_filter('gettext_woocommerce', 'pl_shipping_details_heading', 99, 2);
		}
	},
	1
);
add_action(
	'woocommerce_checkout_billing',
	function () {
		remove_filter('gettext_woocommerce', 'pl_shipping_details_heading', 99);
	},
	999
);

/* No "Ship to a different address?" and no second address. The order notes in the same block stay. */
add_action(
	'woocommerce_checkout_shipping',
	function () {
		if (pl_shipping_details_on()) {
			add_filter('woocommerce_cart_needs_shipping_address', '__return_false', 999);
		}
	},
	1
);
add_action(
	'woocommerce_checkout_shipping',
	function () {
		remove_filter('woocommerce_cart_needs_shipping_address', '__return_false', 999);
	},
	999
);

/*
 * A returning customer may have a saved shipping address that is not the billing one. This form now says where the parcel
 * goes, so it opens with the shipping address, all of it: never a mix of the two.
 */
add_filter(
	'woocommerce_checkout_get_value',
	function ($value, $input) {
		if (null !== $value || !preg_match('/^billing_(first_name|last_name|company|address_1|address_2|city|state|postcode|country)$/', (string) $input, $m)) {
			return $value;
		}
		$customer = pl_shipping_details_on() && function_exists('WC') ? WC()->customer : null;
		if (!$customer || '' === trim((string) $customer->get_shipping_address_1()) || '' === trim((string) $customer->get_shipping_postcode())) {
			return $value;
		}
		$saved = (string) $customer->{'get_shipping_' . $m[1]}();
		return '' === $saved && in_array($m[1], array('first_name', 'last_name'), true) ? $value : $saved;
	},
	20,
	2
);

/* "Billing Street address is a required field." becomes "Street address is a required field." */
add_filter(
	'gettext_with_context_woocommerce',
	function ($text, $original, $context) {
		return 'Billing %s' === $original && 'checkout-validation' === $context && pl_shipping_details_on() ? '%s' : $text;
	},
	99,
	3
);
