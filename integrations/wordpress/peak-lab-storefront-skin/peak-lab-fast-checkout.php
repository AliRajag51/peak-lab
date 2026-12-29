<?php
/**
 * Peak Lab headless storefront: fewer WordPress starts between the cart and the checkout.
 *
 * Every step of a checkout click starts the whole of WordPress (about 2 seconds here). Two of those steps are saved.
 * Nothing is cached: every price, stock level and cart is still read from the database at that moment.
 */

defined( 'ABSPATH' ) || exit;

/*
 * 1. Checkout in 3 starts instead of 5.
 *
 * The hand-off (NVM Headless Core) sends the browser back to www once, only to prove it is the browser that pressed
 * Checkout: www holds a secret in a cookie and WordPress knows its SHA-256. www now puts that same secret in a cookie
 * both addresses can read, so WordPress checks it here at once. The checks are NVM's own (single-use code, 120 seconds,
 * same browser, page navigation only) and NVM still opens the cart and signs the customer in.
 * Without the cookie, or if anything is different, nothing is touched and the hand-off goes the long way as before.
 */
add_action(
	'wp_loaded',
	function () {
		// phpcs:disable WordPress.Security.NonceVerification, WordPress.Security.ValidatedSanitizedInput
		$state = $_COOKIE['pl_checkout_state'] ?? '';
		$code  = $_GET['code'] ?? '';
		$dest  = $_SERVER['HTTP_SEC_FETCH_DEST'] ?? '';
		if ( empty( $_GET['nvm-cart-handoff'] ) || ! empty( $_GET['phase'] )
			|| ! is_string( $state ) || ! preg_match( '/\A[a-f0-9]{64}\z/D', $state )
			|| ! is_string( $code ) || ! preg_match( '/\A[a-f0-9]{48}\z/D', $code )
			|| ( '' !== $dest && 'document' !== $dest )
			|| ! class_exists( 'NVM_Headless_Bridge' ) ) {
			return;
		}
		try {
			$consume = new ReflectionMethod( 'NVM_Headless_Bridge', 'consume_code_data' );
			$mint    = new ReflectionMethod( 'NVM_Headless_Bridge', 'mint_code' );
			$consume->setAccessible( true );
			$mint->setAccessible( true );
		} catch ( ReflectionException $e ) {
			return; // another NVM version: the long way
		}

		$handoff = $consume->invoke( null, $code, 'checkout' );
		if ( ! is_array( $handoff ) ) {
			return; // used or expired: NVM says so
		}
		unset( $handoff['p'] );
		$expected = (string) ( $handoff['checkout_state_hash'] ?? '' );
		$same     = 2 === (int) ( $handoff['checkout_handoff_version'] ?? 1 )
			&& preg_match( '/\A[a-f0-9]{64}\z/D', $expected )
			&& hash_equals( $expected, hash( 'sha256', $state ) );

		if ( $same ) {
			// As NVM's own first step and its confirm-handoff do.
			$handoff['redirect_to'] = 'cart' === ( $_GET['redirect_to'] ?? '' ) ? 'cart' : '';
			$handoff['return_to']   = NVM_Headless_Bridge::safe_path( wp_unslash( $_GET['return_to'] ?? '' ) );
			unset( $handoff['checkout_state_hash'], $handoff['checkout_handoff_version'] );
		}
		// Not the same browser: the code goes back as it was, and NVM decides.
		$next = $mint->invoke( null, (string) ( $handoff['cid'] ?? '' ), $same ? 'checkout-final' : 'checkout', $handoff );
		if ( ! is_string( $next ) || '' === $next ) {
			return; // NVM answers "expired"; the customer presses Checkout again
		}
		$_GET['code'] = $next;
		if ( $same ) {
			$_GET['phase'] = 'final';
			setcookie( 'pl_checkout_state', '', array( 'expires' => 1, 'path' => '/', 'domain' => '.peaklabpeptides.com', 'secure' => true, 'httponly' => true, 'samesite' => 'Lax' ) );
		}
		// phpcs:enable
	},
	2 // after the cart cache rules (1), before the hand-off itself (5)
);

/*
 * 2. The first Add to cart in 1 start instead of 2.
 *
 * www used to ask for an empty cart first, only to get its token. With this header the token of a new, empty guest cart
 * is made here and the product goes straight in. Anyone may start an empty cart anyway (GET /cart gives the same token).
 */
add_action(
	'plugins_loaded',
	function () {
		$tokens = '\Automattic\WooCommerce\StoreApi\Utilities\CartTokenUtils';
		if ( empty( $_SERVER['HTTP_X_PL_NEW_CART'] ) || ! empty( $_SERVER['HTTP_CART_TOKEN'] )
			|| 'POST' !== ( $_SERVER['REQUEST_METHOD'] ?? '' )
			|| ! preg_match( '~/wc/store/v1/cart/add-item/?(\?|$)~', (string) ( $_SERVER['REQUEST_URI'] ?? '' ) ) // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
			|| ! class_exists( $tokens ) ) {
			return;
		}
		$_SERVER['HTTP_CART_TOKEN'] = $tokens::get_cart_token( 't_' . bin2hex( random_bytes( 15 ) ) );
	},
	20
);
