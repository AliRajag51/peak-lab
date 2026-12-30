<?php
/**
 * Plugin Name: Peak Lab Deals
 * Description: Bulk pricing for vials (3 = 15% off, 5 = 1 free, 10+ = 40% off) charged by WooCommerce itself, and no percentage code on top of bulk pricing.
 * Version: 1.2.0
 * Requires Plugins: woocommerce
 *
 * Installed on the live store on 22 Dec 2026 on the owner's word, after testing on the staging copy (production change
 * R14 in docs/production-requirements.md).
 *
 * The storefront shows the same rules (src/data/pricing.js). They have to be charged here, or the cart and the bill
 * disagree. Ported from StrikePoint Deals 1.0.4, which does this on the live StrikePoint store.
 *
 *  - Per product and size in the cart: 3-4 vials are 15% off, 5-9 have one free, 10 or more are 40% off. Not for
 *    atomizers, 10-vial kits (already bulk priced), storage cases or memberships.
 *  - Devin, 22 Dec 2026: "Don't let codes stack with bulk pricing, the same for Peak Lab when that launches." A
 *    percentage or per-item code such as WINTER20 skips every line with bulk pricing, 10-vial kits included, and still
 *    works on the rest. Fixed-amount codes (credit a customer was given) are left alone.
 *  - Members get an extra 10% off the bulk price, from 3 vials up (client, 31 Dec 2026; until then a member paid the
 *    bulk price like everyone else). It takes the place of the theme's 20%, which still applies to lines without a
 *    bulk deal. A 10-vial kit is already bulk priced: a member pays the kit price.
 *
 *  - A free 10 mL bacteriostatic water comes with $450 or more of products (30 mL until 30 Dec 2026): added to the cart as a
 *    $0 line, taken away when the cart drops below. The amount counts after bulk pricing and before codes and the member
 *    20%, without memberships: the number the storefront's cart shows. As StrikePoint Deals does.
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
	const MEMBER_BULK_OFF = 0.10;

	const GIFT_MIN  = 450.0;
	const GIFT_SLUG = 'bacteriostatic-water';

	private static $busy = false;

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

	/** One unit's price in a line of $qty: the discount, the free units spread over the line, a member's 10%, rounded once. */
	public static function unit_price( $base, $kind, $qty, $member = false ) {
		list( $off, $free ) = self::tier( $kind, $qty );
		return $off || $free ? round( $base * ( 1 - $off ) * ( $qty - $free ) / $qty * ( $member ? 1 - self::MEMBER_BULK_OFF : 1 ), 2 ) : $base;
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

	/** The free water: the 10 mL size of the BAC water, while it is sold and in stock. */
	private static function gift_variation() {
		$post = get_page_by_path( self::GIFT_SLUG, OBJECT, 'product' );
		$prod = $post && 'publish' === $post->post_status ? wc_get_product( $post->ID ) : null;
		if ( ! $prod || ! $prod->is_type( 'variable' ) ) {
			return null;
		}
		foreach ( $prod->get_children() as $vid ) {
			$v = wc_get_product( $vid );
			if ( $v && $v->is_in_stock() && preg_match( '/^10\s*ml$/i', trim( (string) current( $v->get_attributes() ) ) ) ) {
				return $v;
			}
		}
		return null;
	}

	private static function is_membership( $product ) {
		return has_term( 'memberships', 'product_cat', $product->is_type( 'variation' ) ? $product->get_parent_id() : $product->get_id() );
	}

	/** Adds the free water once the products reach its amount, takes it away below it, and keeps it one bottle at $0. */
	private static function gift( $cart, $goods, $key ) {
		$gift   = $goods >= self::GIFT_MIN ? self::gift_variation() : null;
		if ( $gift && ! $key ) {
			$key = $cart->add_to_cart( $gift->get_parent_id(), 1, $gift->get_id(), $gift->get_attributes(), array( 'pl_gift' => true ) );
		} elseif ( $key && ! $gift ) {
			$cart->remove_cart_item( $key );
			unset( $cart->removed_cart_contents[ $key ] ); // no "undo" for a gift that is no longer earned
			$key = null;
		}
		if ( $key && isset( $cart->cart_contents[ $key ] ) ) {
			$cart->cart_contents[ $key ]['quantity'] = 1;
			$cart->cart_contents[ $key ]['data']->set_price( 0 );
		}
	}

	/** The gift's quantity cannot be changed. */
	public static function gift_fixed( $editable, $product, $item = null ) {
		return is_array( $item ) && ! empty( $item['pl_gift'] ) ? false : $editable;
	}

	/**
	 * After the theme's member pricing (priority 5). Only lines with a deal are priced here, from the store's own
	 * price, so running twice in a request gives the same answer.
	 */
	public static function cart( $cart ) {
		if ( self::$busy || ( is_admin() && ! wp_doing_ajax() ) ) {
			return;
		}
		self::$busy = true; // adding the gift counts the cart again
		try {
			self::prices( $cart );
		} finally {
			self::$busy = false;
		}
	}

	private static function prices( $cart ) {
		$member = self::member();
		$goods  = 0;
		$gift   = null;
		foreach ( $cart->get_cart() as $key => $item ) {
			if ( ! empty( $item['pl_gift'] ) ) {
				$gift = $key;
				continue;
			}
			$qty  = (int) $item['quantity'];
			$kind = self::kind( $item['data'] );
			list( $off, $free ) = self::tier( $kind, $qty );
			$member_kit = $member && 'kit' === $kind;
			$fresh = wc_get_product( $item['variation_id'] ? $item['variation_id'] : $item['product_id'] );
			$base  = $fresh ? (float) $fresh->get_price( 'edit' ) : 0; // 'edit': before the theme's member filter
			if ( $base <= 0 ) {
				continue;
			}
			if ( ! self::is_membership( $fresh ) ) {
				$goods += self::unit_price( $base, $kind, $qty ) * $qty;
			}
			if ( ! $off && ! $free && ! $member_kit ) {
				continue;
			}
			if ( $member_kit ) {
				$item['data']->set_price( $base ); // the kit price is the bulk price: no member 20% on top
				continue;
			}
			// From the store's own price: the theme's 20% is not in it, a member's 10% off the bulk price is.
			$item['data']->set_price( self::unit_price( $base, $kind, $qty, $member ) );
		}
		self::gift( $cart, round( $goods, 2 ), $gift );
	}

	/** A code takes nothing off a cart line that is already bulk priced. Placed orders are left as they are. */
	public static function code_on_line( $valid, $product, $coupon, $item = null ) {
		if ( ! $valid || ! is_array( $item ) || ! isset( $item['quantity'] ) || ! $product instanceof WC_Product ) {
			return $valid;
		}
		if ( ! empty( $item['pl_gift'] ) ) {
			return false; // nothing to take off the free water, so it must not keep a code on the cart at $0
		}
		return self::is_bulk( self::kind( $product ), (int) $item['quantity'] ) ? false : $valid;
	}

	/** Said when a code has nothing left to work on. */
	public static function code_refused( $text, $code, $coupon = null ) {
		if ( WC_Coupon::E_WC_COUPON_NOT_APPLICABLE !== (int) $code || ! function_exists( 'WC' ) || ! WC()->cart ) {
			return $text;
		}
		foreach ( WC()->cart->get_cart() as $item ) {
			if ( empty( $item['pl_gift'] ) && $item['data'] instanceof WC_Product && self::is_bulk( self::kind( $item['data'] ), (int) $item['quantity'] ) ) {
				return 'Codes cannot be combined with bulk pricing. This code works on items without it.';
			}
		}
		return $text;
	}

	public static function line_data( $data, $item ) {
		$pack = empty( $item['pl_gift'] ) && $item['data'] instanceof WC_Product ? self::pack( $item['data'], $item['quantity'] ) : '';
		if ( '' !== $pack ) {
			$data[] = array( 'key' => 'Pack', 'value' => $pack );
		}
		return $data;
	}

	public static function order_line( $line, $key, $values ) {
		$pack = empty( $values['pl_gift'] ) && $values['data'] instanceof WC_Product ? self::pack( $values['data'], $values['quantity'] ) : '';
		if ( '' !== $pack ) {
			$line->add_meta_data( 'Pack', $pack, true );
		}
	}

	/**
	 * The 10-vial kit products are drafted (22 Dec 2026): a kit is now ten of the single vial at the 10+ price. An old
	 * kit address that now finds nothing goes to its single-vial product. The list is the option
	 * peak_lab_deals_retired_kits, { kit slug: single product id }, written when the kits were drafted.
	 */
	public static function retired_kit() {
		if ( ! is_404() ) {
			return;
		}
		$map = get_option( 'peak_lab_deals_retired_kits' );
		if ( ! is_array( $map ) || ! $map ) {
			return;
		}
		$path = (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '', PHP_URL_PATH );
		$slug = sanitize_title( basename( untrailingslashit( $path ) ) );
		if ( ! isset( $map[ $slug ] ) ) {
			return;
		}
		$single = wc_get_product( (int) $map[ $slug ] );
		if ( $single && 'publish' === $single->get_status() ) {
			wp_safe_redirect( get_permalink( $single->get_id() ), 301 );
			exit;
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
		add_filter( 'woocommerce_store_api_product_quantity_editable', array( self::class, 'gift_fixed' ), 10, 3 );
		add_action( 'template_redirect', array( self::class, 'retired_kit' ), 5 );
	}
}

Peak_Lab_Deals::boot();
