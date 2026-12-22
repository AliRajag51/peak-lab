<?php
/**
 * Plugin Name: Peak Lab Deals
 * Description: Bulk pricing for vials (3 = 15% off, 5 = 1 free, 10+ = 40% off) charged by WooCommerce itself, and no percentage code on top of bulk pricing.
 * Version: 0.1.0
 * Requires Plugins: woocommerce
 *
 * PREPARED LOCALLY, NOT INSTALLED. Production change R14 in docs/production-requirements.md: install only with the
 * owner's approval, on a test copy of the store first, before the storefront's checkout button is opened.
 *
 * The storefront shows the same rules (src/data/pricing.js). They have to be charged here, or the cart and the bill
 * disagree. Ported from StrikePoint Deals 1.0.4, which does this on the live StrikePoint store.
 *
 *  - Per product and size in the cart: 3-4 vials are 15% off, 5-9 have one free, 10 or more are 40% off. Not for
 *    atomizers, 10-vial kits (already bulk priced), storage cases or memberships.
 *  - Devin, 22 Dec 2026: "Don't let codes stack with bulk pricing, the same for Peak Lab when that launches." A
 *    percentage or per-item code such as WINTER20 skips every line with bulk pricing, 10-vial kits included, and still
 *    works on the rest. Fixed-amount codes (credit a customer was given) are left alone.
 *  - The 20% member discount (plp_* functions in the theme) stays on top, as the store applies it today.
 *
 * Off without the admin: define( 'PEAK_LAB_DEALS', false ); in wp-config.php. Rollback: deactivate. Nothing is saved
 * except a "Pack" note on order lines.
 */

defined( 'ABSPATH' ) || exit;

final class Peak_Lab_Deals {

	/** min quantity => share off, units free. The same table as src/data/pricing.js. */
	const TIERS = array(
		3  => array( 0.15, 0 ),
		5  => array( 0.0, 1 ),
		10 => array( 0.40, 0 ),
	);
	const MEMBER_OFF = 0.20;

	/** vial, kit, or '' for everything without bulk pricing. */
	public static function kind( $product ) {
		$parent = $product->is_type( 'variation' ) ? wc_get_product( $product->get_parent_id() ) : $product;
		if ( ! $parent ) {
			return '';
		}
		$terms = get_the_terms( $parent->get_id(), 'product_cat' );
		return self::kind_of( $terms && ! is_wp_error( $terms ) ? wp_list_pluck( $terms, 'slug' ) : array(), $parent->get_name() );
	}

	/** The storefront's own order: membership, sprays, kits, then the rest (src/lib/catalog/map.js). */
	public static function kind_of( $cats, $name ) {
		if ( array_intersect( array( 'memberships', 'sprays' ), $cats ) || preg_match( '/storage case/i', $name ) ) {
			return '';
		}
		return in_array( 'bulk-peptide-kits', $cats, true ) ? 'kit' : 'vial';
	}

	/** array( share off, units free ) for a quantity of one product and size. */
	public static function tier( $kind, $qty ) {
		$found = array( 0, 0 );
		if ( 'vial' === $kind ) {
			foreach ( self::TIERS as $min => $deal ) {
				if ( $qty >= $min ) {
					$found = $deal;
				}
			}
		}
		return $found;
	}

	/** Is this line already at a bulk price? */
	public static function is_bulk( $kind, $qty ) {
		list( $off, $free ) = self::tier( $kind, $qty );
		return 'kit' === $kind || $off || $free;
	}

	/** One unit's price in a line of $qty: the discount, then the free units spread over the line, rounded once. */
	public static function unit_price( $base, $kind, $qty ) {
		list( $off, $free ) = self::tier( $kind, $qty );
		return $off || $free ? round( $base * ( 1 - $off ) * ( $qty - $free ) / $qty, 2 ) : $base;
	}

	/** "10 vials, 40% off". Empty without a deal. */
	public static function pack( $product, $qty ) {
		list( $off, $free ) = self::tier( self::kind( $product ), (int) $qty );
		return $off || $free ? (int) $qty . ' vials, ' . ( $free ? $free . ' free' : round( $off * 100 ) . '% off' ) : '';
	}

	/** Does the theme give this cart the member discount? */
	private static function member() {
		return ( function_exists( 'plp_is_active_member' ) && plp_is_active_member() )
			|| ( function_exists( 'plp_cart_has_membership' ) && plp_cart_has_membership() )
			// the storefront's cart of a signed-in member (peak-lab-headless-companion, R13)
			|| ( function_exists( 'plhc_cart_customer_is_member' ) && plhc_cart_customer_is_member() );
	}

	/**
	 * After the theme's member pricing (priority 5). Only lines with a deal are priced here, from the store's own
	 * price, so running twice in a request gives the same answer.
	 */
	public static function cart( $cart ) {
		if ( is_admin() && ! wp_doing_ajax() ) {
			return;
		}
		$member = self::member();
		foreach ( $cart->get_cart() as $item ) {
			$qty  = (int) $item['quantity'];
			$kind = self::kind( $item['data'] );
			list( $off, $free ) = self::tier( $kind, $qty );
			if ( ! $off && ! $free ) {
				continue;
			}
			$fresh = wc_get_product( $item['variation_id'] ? $item['variation_id'] : $item['product_id'] );
			$base  = $fresh ? (float) $fresh->get_price( 'edit' ) : 0; // 'edit': before the theme's member filter
			if ( $base <= 0 ) {
				continue;
			}
			$unit = self::unit_price( $base, $kind, $qty );
			$item['data']->set_price( $member ? $unit * ( 1 - self::MEMBER_OFF ) : $unit );
		}
	}

	/** A code takes nothing off a cart line that is already bulk priced. Placed orders are left as they are. */
	public static function code_on_line( $valid, $product, $coupon, $item = null ) {
		if ( ! $valid || ! is_array( $item ) || ! isset( $item['quantity'] ) || ! $product instanceof WC_Product ) {
			return $valid;
		}
		return self::is_bulk( self::kind( $product ), (int) $item['quantity'] ) ? false : $valid;
	}

	/** Said when a code has nothing left to work on. */
	public static function code_refused( $text, $code, $coupon = null ) {
		if ( WC_Coupon::E_WC_COUPON_NOT_APPLICABLE !== (int) $code || ! function_exists( 'WC' ) || ! WC()->cart ) {
			return $text;
		}
		foreach ( WC()->cart->get_cart() as $item ) {
			if ( $item['data'] instanceof WC_Product && self::is_bulk( self::kind( $item['data'] ), (int) $item['quantity'] ) ) {
				return 'Codes cannot be combined with bulk pricing. This code works on items without it.';
			}
		}
		return $text;
	}

	public static function line_data( $data, $item ) {
		$pack = $item['data'] instanceof WC_Product ? self::pack( $item['data'], $item['quantity'] ) : '';
		if ( '' !== $pack ) {
			$data[] = array( 'key' => 'Pack', 'value' => $pack );
		}
		return $data;
	}

	public static function order_line( $line, $key, $values ) {
		$pack = $values['data'] instanceof WC_Product ? self::pack( $values['data'], $values['quantity'] ) : '';
		if ( '' !== $pack ) {
			$line->add_meta_data( 'Pack', $pack, true );
		}
	}

	public static function boot() {
		if ( defined( 'PEAK_LAB_DEALS' ) && ! PEAK_LAB_DEALS ) {
			return;
		}
		add_action( 'woocommerce_before_calculate_totals', array( self::class, 'cart' ), 20 );
		add_filter( 'woocommerce_coupon_is_valid_for_product', array( self::class, 'code_on_line' ), 20, 4 );
		add_filter( 'woocommerce_coupon_error', array( self::class, 'code_refused' ), 20, 3 );
		add_filter( 'woocommerce_get_item_data', array( self::class, 'line_data' ), 20, 2 );
		add_action( 'woocommerce_checkout_create_order_line_item', array( self::class, 'order_line' ), 20, 3 );
	}
}

Peak_Lab_Deals::boot();
