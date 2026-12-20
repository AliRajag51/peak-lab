<?php
/**
 * Plugin Name: Peak Lab Attribution Bridge (log only)
 * Description: Saves the headless storefront's traffic source (pl_attr cookie) on each new order, beside what WooCommerce recorded. Never changes an existing field and never stops an order.
 * Version: 0.1.0
 * Requires Plugins: woocommerce
 *
 * PREPARED LOCALLY — NOT INSTALLED. Production change R6 in
 * docs/production-requirements.md; install only with the owner's approval,
 * on an isolated test WordPress first. Ported from the reference project's
 * attribution bridge (same rules as src/lib/attribution.js).
 *
 * WooCommerce's source tracking only starts on this domain, and a shopper's
 * first page here is the checkout, reached from the storefront with no
 * referrer and no campaign tags, so it records every order as "direct". The
 * storefront keeps the real first and last non-direct source in the pl_attr
 * cookie, shared across peaklabpeptides.com (only once the storefront runs on
 * www.peaklabpeptides.com).
 *
 * LOG-ONLY. When an order is placed this saves, on that order only:
 *   _peak_lab_attribution          the storefront's source (first and last)
 *   _peak_lab_attribution_compare  what WooCommerce recorded beside it
 *
 * Switches (WooCommerce > Storefront attribution, default "Log"):
 *   off  nothing is read or saved
 *   log  the two fields above are saved
 * Emergency off, without the admin: define( 'PEAK_LAB_ATTRIBUTION_BRIDGE', false );
 * in wp-config.php. Rollback: switch off, or deactivate/delete this plugin.
 * The saved fields are inert.
 */

defined( 'ABSPATH' ) || exit;

// No class_exists() guard: PHP declares this class before the file runs, so
// such a guard would always be true and boot() would never run. The loader's
// require_once already keeps it from loading twice.
final class Peak_Lab_Attribution_Bridge {

	const OPTION       = 'peak_lab_attribution_bridge';
	const COOKIE       = 'pl_attr';
	const META         = '_peak_lab_attribution';
	const META_COMPARE = '_peak_lab_attribution_compare';
	const LOG_SOURCE   = 'peak-lab-attribution-bridge';
	const MAX_COOKIE   = 2400;
	const VERSION      = 1;

	/* The same rules as src/lib/attribution.js. */
	const LIMITS    = array( 's' => 80, 'm' => 60, 'c' => 120, 'n' => 120, 'k' => 100, 'i' => 60, 'g' => 10, 'r' => 120, 'p' => 200 );
	const TYPES     = array( 'utm', 'organic', 'referral' );
	const CLICK_IDS = array( 'gclid', 'gbraid', 'wbraid', 'msclkid', 'ttclid', 'fbclid' );

	/** Values WooCommerce uses for a visit with no source. */
	const DIRECT = array( '', 'typein', '(direct)', 'direct', '(none)' );

	public static function boot(): void {
		add_action( 'woocommerce_checkout_order_processed', array( self::class, 'on_classic_checkout' ), 99, 3 );
		add_action( 'woocommerce_store_api_checkout_order_processed', array( self::class, 'on_store_api_checkout' ), 99, 1 );
		add_action( 'admin_menu', array( self::class, 'menu' ), 61 );
		add_action( 'admin_post_' . self::OPTION, array( self::class, 'save' ) );
	}

	/* ---------------------------------------------------------------- switch */

	public static function mode(): string {
		if ( defined( 'PEAK_LAB_ATTRIBUTION_BRIDGE' ) && ! PEAK_LAB_ATTRIBUTION_BRIDGE ) return 'off';
		$mode = (string) get_option( self::OPTION, 'log' );
		return 'off' === $mode ? 'off' : 'log';
	}

	/* ----------------------------------------------------------------- order */

	public static function on_classic_checkout( $order_id, $posted_data = array(), $order = null ): void {
		self::record( $order instanceof WC_Order ? $order : $order_id );
	}

	public static function on_store_api_checkout( $order ): void {
		self::record( $order );
	}

	/** Save the storefront's source on the order. Never throws. */
	public static function record( $order ): void {
		try {
			if ( 'off' === self::mode() || ! function_exists( 'wc_get_order' ) ) return;
			$order = $order instanceof WC_Order ? $order : wc_get_order( $order );
			if ( ! $order instanceof WC_Order ) return;
			if ( '' !== (string) $order->get_meta( self::META_COMPARE ) ) return; // already recorded

			$record = self::cookie_record();
			/** Lets tests (and later work) see or adjust the record. Not used in production. */
			$record = apply_filters( 'peak_lab_attribution_bridge_record', $record, $order );
			$record = is_array( $record ) ? self::sanitize_record( $record ) : null;

			if ( $record ) $order->update_meta_data( self::META, wp_json_encode( $record ) );
			$order->update_meta_data( self::META_COMPARE, wp_json_encode( self::compare( $order, $record ) ) );
			$order->save_meta_data();
		} catch ( \Throwable $e ) {
			self::log( 'Order attribution not recorded: ' . $e->getMessage() );
		}
	}

	/** What WooCommerce recorded, beside the storefront's last source. */
	private static function compare( WC_Order $order, ?array $record ): array {
		$woo = array(
			'type'     => (string) $order->get_meta( '_wc_order_attribution_source_type' ),
			'source'   => (string) $order->get_meta( '_wc_order_attribution_utm_source' ),
			'medium'   => (string) $order->get_meta( '_wc_order_attribution_utm_medium' ),
			'campaign' => (string) $order->get_meta( '_wc_order_attribution_utm_campaign' ),
		);
		$last = $record['l'] ?? null;
		$storefront = $last ? array(
			'type'     => $last['t'],
			'source'   => $last['s'],
			'medium'   => $last['m'] ?? '',
			'campaign' => $last['c'] ?? '',
		) : null;

		return array(
			'storefront'         => $storefront,
			'woocommerce'        => array_map( array( self::class, 'short' ), $woo ),
			// Would a later "override" mode have changed the order's source?
			'woocommerce_direct' => in_array( strtolower( $woo['type'] ), self::DIRECT, true ),
			'recorded_at'        => gmdate( 'c' ),
		);
	}

	/* ---------------------------------------------------------------- cookie */

	/** The pl_attr cookie as a checked record, or null. */
	public static function cookie_record(): ?array {
		// phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- checked in full below.
		$raw = isset( $_COOKIE[ self::COOKIE ] ) && is_string( $_COOKIE[ self::COOKIE ] ) ? (string) $_COOKIE[ self::COOKIE ] : '';
		return self::decode( $raw );
	}

	public static function decode( string $raw ): ?array {
		if ( '' === $raw || strlen( $raw ) > self::MAX_COOKIE || ! preg_match( '/^[A-Za-z0-9_-]+$/', $raw ) ) return null;
		$json = base64_decode( strtr( $raw, '-_', '+/' ) . str_repeat( '=', ( 4 - strlen( $raw ) % 4 ) % 4 ), true );
		if ( false === $json || ! wp_check_invalid_utf8( $json ) ) return null;
		$data = json_decode( $json, true, 4 );
		if ( ! is_array( $data ) || ( $data['v'] ?? null ) !== self::VERSION ) return null;
		return self::sanitize_record( $data );
	}

	private static function sanitize_record( array $data ): ?array {
		$first = self::sanitize_touch( $data['f'] ?? null );
		$last  = self::sanitize_touch( $data['l'] ?? null );
		if ( ! $first && ! $last ) return null;
		return array( 'v' => self::VERSION, 'f' => $first ?: $last, 'l' => $last ?: $first );
	}

	private static function sanitize_touch( $touch ): ?array {
		if ( ! is_array( $touch ) || ! in_array( $touch['t'] ?? '', self::TYPES, true ) ) return null;
		$out = array( 't' => $touch['t'] );
		foreach ( self::LIMITS as $key => $max ) {
			$value = self::clean( $touch[ $key ] ?? '', $max );
			if ( '' !== $value ) $out[ $key ] = $value;
		}
		if ( empty( $out['s'] ) ) return null;
		if ( isset( $out['p'] ) && 0 !== strpos( $out['p'], '/' ) ) unset( $out['p'] );
		if ( isset( $out['g'] ) && ! in_array( $out['g'], self::CLICK_IDS, true ) ) unset( $out['g'] );
		$ts = $touch['ts'] ?? null;
		if ( ! is_int( $ts ) || $ts < 1500000000 || $ts > 4000000000 ) return null;
		$out['ts'] = $ts;
		return $out;
	}

	private static function clean( $value, int $max ): string {
		if ( ! is_string( $value ) ) return '';
		$value = preg_replace( '/[\x00-\x1F\x7F<>"\\\\`]/u', '', $value );
		if ( ! is_string( $value ) ) return '';
		$value = trim( (string) preg_replace( '/\s+/u', ' ', sanitize_text_field( $value ) ) );
		return function_exists( 'mb_substr' ) ? mb_substr( $value, 0, $max ) : substr( $value, 0, $max );
	}

	private static function short( string $value ): string {
		return self::clean( $value, 120 );
	}

	private static function log( string $message ): void {
		try {
			if ( function_exists( 'wc_get_logger' ) ) {
				wc_get_logger()->warning( $message, array( 'source' => self::LOG_SOURCE ) );
			}
		} catch ( \Throwable $e ) {
			// Logging only.
		}
	}

	/* ----------------------------------------------------------------- admin */

	public static function menu(): void {
		add_submenu_page( 'woocommerce', 'Storefront attribution', 'Storefront attribution', 'manage_woocommerce', 'peak-lab-attribution-bridge', array( self::class, 'page' ) );
	}

	public static function page(): void {
		if ( ! current_user_can( 'manage_woocommerce' ) ) return;
		$mode   = self::mode();
		$locked = defined( 'PEAK_LAB_ATTRIBUTION_BRIDGE' ) && ! PEAK_LAB_ATTRIBUTION_BRIDGE;

		echo '<div class="wrap"><h1>Storefront attribution</h1>';
		echo '<p>Saves the storefront\'s traffic source on each new order, beside what WooCommerce recorded. Log only: no existing field is changed.</p>';
		if ( $locked ) echo '<p><strong>Turned off in wp-config.php (PEAK_LAB_ATTRIBUTION_BRIDGE).</strong></p>';
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="' . esc_attr( self::OPTION ) . '">';
		wp_nonce_field( self::OPTION );
		echo '<select name="mode"' . disabled( $locked, true, false ) . '>';
		foreach ( array( 'log' => 'Log: save the source on new orders', 'off' => 'Off' ) as $value => $label ) {
			echo '<option value="' . esc_attr( $value ) . '"' . selected( $mode, $value, false ) . '>' . esc_html( $label ) . '</option>';
		}
		echo '</select> ';
		submit_button( 'Save', 'primary', 'submit', false );
		echo '</form>';

		echo '<h2>Last 25 orders</h2><table class="widefat striped"><thead><tr><th>Order</th><th>Storefront (last source)</th><th>WooCommerce</th></tr></thead><tbody>';
		$orders = function_exists( 'wc_get_orders' ) ? wc_get_orders( array( 'limit' => 25, 'orderby' => 'date', 'order' => 'DESC' ) ) : array();
		foreach ( $orders as $order ) {
			if ( ! $order instanceof WC_Order ) continue;
			$compare = json_decode( (string) $order->get_meta( self::META_COMPARE ), true );
			$cell    = static function ( $row ) {
				if ( ! is_array( $row ) ) return '—';
				return esc_html( trim( implode( ' / ', array_filter( array( $row['type'] ?? '', $row['source'] ?? '', $row['medium'] ?? '', $row['campaign'] ?? '' ) ) ) ) ?: '—' );
			};
			echo '<tr><td>#' . esc_html( $order->get_order_number() ) . '</td>';
			if ( ! is_array( $compare ) ) {
				echo '<td colspan="2">Not recorded</td></tr>';
				continue;
			}
			echo '<td>' . $cell( $compare['storefront'] ?? null ) . '</td><td>' . $cell( $compare['woocommerce'] ?? null ) . '</td></tr>'; // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in $cell.
		}
		echo '</tbody></table></div>';
	}

	public static function save(): void {
		if ( ! current_user_can( 'manage_woocommerce' ) ) wp_die( 'Not allowed.' );
		check_admin_referer( self::OPTION );
		$mode = isset( $_POST['mode'] ) ? sanitize_key( wp_unslash( $_POST['mode'] ) ) : 'log';
		update_option( self::OPTION, 'off' === $mode ? 'off' : 'log', false );
		wp_safe_redirect( admin_url( 'admin.php?page=peak-lab-attribution-bridge' ) );
		exit;
	}
}

Peak_Lab_Attribution_Bridge::boot();
