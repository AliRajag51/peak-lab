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

/*
 * A cart built on www is never deleted because of a WooCommerce cookie left in the browser.
 *
 * Someone who signs out on www (or whose WordPress login ran out) keeps a WooCommerce cookie that names their account.
 * On the next WordPress page WooCommerce sees "this cookie's owner is logged out" and deletes the account's saved cart
 * (WC_Session_Handler::init_session_cookie, destroy_session), which by then can be the one just built on www. And a
 * leftover guest cookie would replace the account's cart with the guest's. The hand-off names the right cart itself, so
 * there the browser's cookie is not read at all; on other pages only a cookie of an account that is not logged in is
 * dropped. The page then starts with a fresh session, as WooCommerce does too, but the saved cart stays.
 */
add_action(
	'init',
	function () {
		$name  = apply_filters( 'woocommerce_cookie', 'wp_woocommerce_session_' . COOKIEHASH ); // phpcs:ignore WooCommerce.Commenting.CommentHooks
		$value = isset( $_COOKIE[ $name ] ) && is_string( $_COOKIE[ $name ] ) ? wp_unslash( $_COOKIE[ $name ] ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
		if ( '' === $value ) {
			return;
		}
		$owner   = explode( '|', $value )[0];
		$handoff = ! empty( $_GET['nvm-cart-handoff'] ); // phpcs:ignore WordPress.Security.NonceVerification
		$orphan  = ctype_digit( $owner ) && (int) $owner !== get_current_user_id();
		if ( ! $handoff && ! $orphan ) {
			return;
		}
		unset( $_COOKIE[ $name ] );
		if ( $orphan && ! headers_sent() ) {
			setcookie( $name, '', time() - YEAR_IN_SECONDS, COOKIEPATH ? COOKIEPATH : '/', (string) COOKIE_DOMAIN, is_ssl(), true );
		}
	},
	PHP_INT_MIN
);

/*
 * A signed-in customer's cart is loaded before the hand-off signs them in.
 *
 * The hand-off (NVM apply_session) reads the account's cart with get_session_data(), which answers "empty" for a browser
 * without a WooCommerce cookie. It then signs the customer in, and WooCommerce saves that empty session, with only their
 * address in it, over the cart they built on www: checkout sent them back with an empty cart (RayVan Hawkins, 22 Dec
 * 2026). Saying that this request has a session makes it read the saved cart. Nothing is sent to the browser here.
 */
add_action(
	'wp_loaded',
	function () {
		if ( empty( $_GET['nvm-cart-handoff'] ) || empty( $_GET['code'] ) || ! function_exists( 'WC' ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		if ( WC()->session instanceof WC_Session_Handler && property_exists( 'WC_Session_Handler', '_has_cookie' ) ) {
			$has = new ReflectionProperty( 'WC_Session_Handler', '_has_cookie' );
			$has->setAccessible( true );
			$has->setValue( WC()->session, true );
		}
	},
	1 // the hand-off itself runs at 5
);
