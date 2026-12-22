<?php
/**
 * Peak Lab headless storefront: the checkout always opens with the cart the customer built on www.
 *
 * The storefront changes the cart through WooCommerce's Store API with a Cart-Token. WooCommerce then saves the cart
 * in the database (StoreApi\SessionHandler::save_data) but leaves its own cached copy of that session alone, while
 * the checkout page (WC_Session_Handler::get_session) reads the cached copy first. With a lasting object cache
 * (Redis) a customer who had been on WordPress before got that older cart at checkout: often an empty one, which
 * WooCommerce answers by sending them back to the cart (Devin's video, 22 Dec 2026).
 *
 * So the cached copy is dropped after every storefront cart request, and once more when a checkout hand-off starts.
 * The next page reads the cart from the database. No cart, order or setting is changed.
 */

defined( 'ABSPATH' ) || exit;

/** Forget the cached copy of one WooCommerce session; the database keeps the cart. */
function pl_cart_cache_forget( $customer_id ) {
	$customer_id = (string) $customer_id;
	if ( '' === $customer_id || ! defined( 'WC_SESSION_CACHE_GROUP' ) || ! class_exists( 'WC_Cache_Helper' ) ) {
		return;
	}
	wp_cache_delete( WC_Cache_Helper::get_cache_prefix( WC_SESSION_CACHE_GROUP ) . $customer_id, WC_SESSION_CACHE_GROUP );
}

// After a Cart-Token request: WooCommerce saves on shutdown 20, this runs right after it.
add_action(
	'shutdown',
	function () {
		$handler = '\Automattic\WooCommerce\StoreApi\SessionHandler';
		if ( ! function_exists( 'WC' ) || ! class_exists( $handler, false ) ) {
			return;
		}
		$session = WC()->session ?? null;
		if ( $session instanceof $handler ) {
			pl_cart_cache_forget( $session->get_customer_id() );
		}
	},
	21
);

// The storefront asks for a checkout hand-off (NVM /handoff-code) with the cart's token.
add_filter(
	'rest_request_before_callbacks',
	function ( $response, $handler, $request ) {
		$tokens = '\Automattic\WooCommerce\StoreApi\Utilities\CartTokenUtils';
		if ( ! $request instanceof WP_REST_Request || '/handoff-code' !== substr( $request->get_route(), -13 ) || ! class_exists( $tokens ) ) {
			return $response;
		}
		$token = $request->get_param( 'cart_token' );
		if ( is_string( $token ) && '' !== $token && $tokens::validate_cart_token( $token ) ) {
			$payload = $tokens::get_cart_token_payload( $token );
			pl_cart_cache_forget( $payload['user_id'] ?? '' );
		}
		return $response;
	},
	10,
	3
);
