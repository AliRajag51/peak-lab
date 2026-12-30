<?php
/**
 * Plugin Name: Gift Tiers
 * Description: Spend an amount, choose free gifts from a list. The amounts, the number of gifts and the lists are set under WooCommerce > Gift Tiers.
 * Version: 1.0.0
 * Requires Plugins: woocommerce
 *
 * Asked for by the client team on 30 Dec 2026, for Peak Lab and StrikePoint: one gift from the list of each level
 * reached, at $250, $500, $750 and $1,000 (Devin's lists). Built the way Voltera's gift ladder is.
 *
 *  - What counts is what the shopper pays for goods after every discount and code; shipping and memberships do not.
 *  - Levels add up: $500 gives the gift of $250 too. Without that tick only the highest level reached counts.
 *  - A gift is an ordinary $0 cart line, so stock, packing slips and emails work by themselves. It leaves the cart when
 *    the order drops below its level. Its quantity is fixed at one, codes do not see it, and the shop's own deals
 *    (bulk pricing, the free bacteriostatic water) neither count nor price it.
 *  - Off until switched on: "off", "admins" (administrators only) or "all".
 */

defined( 'ABSPATH' ) || exit;

final class Gift_Tiers {

	const OPTION = 'gift_tiers';
	const PAGE   = 'gift-tiers';
	const NS     = 'gift-tiers';
	const FLAG   = 'gift_tier'; // on the cart line: the level it was chosen at, in dollars
	const ROWS   = 5;

	private static $busy   = false;
	private static $adding = false;

	/* -------------------------------------------------------- settings */

	public static function defaults() {
		return array(
			'audience' => 'off',
			'adds_up'  => 'yes',
			'tiers'    => array(
				array( 'min' => 250, 'pick' => 1, 'gifts' => array() ),
				array( 'min' => 500, 'pick' => 1, 'gifts' => array() ),
				array( 'min' => 750, 'pick' => 1, 'gifts' => array() ),
				array( 'min' => 1000, 'pick' => 1, 'gifts' => array() ),
			),
		);
	}

	public static function settings() {
		$saved = get_option( self::OPTION, array() );
		return array_merge( self::defaults(), is_array( $saved ) ? $saved : array() );
	}

	/** Does this shopper have the offer? */
	private static function allowed() {
		$audience = self::settings()['audience'];
		if ( 'all' === $audience ) {
			return true;
		}
		if ( 'admins' !== $audience ) {
			return false;
		}
		$id = get_current_user_id();
		// The storefront's cart: WooCommerce has checked the Cart-Token, and only an account's session has a user id.
		if ( ! $id && function_exists( 'WC' ) && WC()->session ) {
			$customer = (string) WC()->session->get_customer_id();
			$id       = ctype_digit( $customer ) ? (int) $customer : 0;
		}
		return $id && user_can( $id, 'manage_options' );
	}

	/** A gift the shop sells now, a single product or size. A stock count below zero is fine: both shops go on selling those. */
	private static function available( $id ) {
		$product = wc_get_product( $id );
		if ( ! $product || ! $product->is_type( array( 'simple', 'variation' ) ) || 'publish' !== $product->get_status()
			|| ! $product->is_purchasable() || ! $product->is_in_stock() ) {
			return null;
		}
		return $product;
	}

	/** Levels with something to give, smallest first: array( min, pick, gifts => id => product ). */
	private static function levels() {
		static $levels = null;
		if ( null === $levels ) {
			$levels = array();
			foreach ( self::settings()['tiers'] as $tier ) {
				$gifts = array();
				foreach ( $tier['gifts'] as $id ) {
					$product = self::available( $id );
					if ( $product ) {
						$gifts[ (int) $id ] = $product;
					}
				}
				if ( $gifts ) {
					$levels[ (int) $tier['min'] ] = array( 'pick' => min( (int) $tier['pick'], count( $gifts ) ), 'gifts' => $gifts );
				}
			}
			ksort( $levels );
		}
		return $levels;
	}

	/** The levels whose gifts this amount gives. */
	private static function earned( $spend ) {
		$earned = array_filter( self::levels(), function ( $min ) use ( $spend ) {
			return $spend >= $min;
		}, ARRAY_FILTER_USE_KEY );
		return 'yes' === self::settings()['adds_up'] ? $earned : array_slice( $earned, -1, 1, true );
	}

	/* ------------------------------------------------------------ cart */

	private static function level_of( $item ) {
		return is_array( $item ) ? (int) ( $item[ self::FLAG ] ?? 0 ) : 0;
	}

	private static function line_id( $item ) {
		return (int) ( ! empty( $item['variation_id'] ) ? $item['variation_id'] : ( $item['product_id'] ?? 0 ) );
	}

	/** Paid for goods, after line discounts, codes and discounts given as a fee. */
	public static function spend( $cart ) {
		$spend = 0.0;
		foreach ( $cart->cart_contents as $item ) {
			if ( ! self::level_of( $item ) && ! has_term( 'memberships', 'product_cat', $item['product_id'] ) ) {
				$spend += (float) ( $item['line_total'] ?? 0 );
			}
		}
		foreach ( (array) $cart->get_fees() as $fee ) {
			// Not the discount for a payment method: a gift must not disappear when one is picked at checkout.
			if ( ! preg_match( '/discount for using|payment/i', (string) ( $fee->name ?? '' ) ) ) {
				$spend += min( 0.0, (float) $fee->amount );
			}
		}
		return max( 0.0, round( $spend, 2 ) );
	}

	/** Only this file may mark a line as a gift. */
	public static function reject_outside_flag( $data ) {
		if ( ! self::$adding && is_array( $data ) ) {
			unset( $data[ self::FLAG ] );
		}
		return $data;
	}

	/** The shop's own deals (priority 20) go through the cart without the gifts. */
	public static function hide() {
		add_filter( 'woocommerce_get_cart_contents', array( self::class, 'without_gifts' ), PHP_INT_MAX );
	}

	public static function unhide() {
		remove_filter( 'woocommerce_get_cart_contents', array( self::class, 'without_gifts' ), PHP_INT_MAX );
	}

	public static function without_gifts( $items ) {
		return is_array( $items ) ? array_filter( $items, function ( $item ) {
			return ! self::level_of( $item );
		} ) : $items;
	}

	public static function price( $cart ) {
		if ( ! is_object( $cart ) ) {
			return;
		}
		foreach ( $cart->cart_contents as $key => $item ) {
			if ( self::level_of( $item ) ) {
				// A copy, so a paid line of the same product keeps its price.
				$cart->cart_contents[ $key ]['data'] = clone $item['data'];
				$cart->cart_contents[ $key ]['data']->set_price( 0 );
				// not "savings" either: the checkout adds up regular prices
				$cart->cart_contents[ $key ]['data']->set_regular_price( 0 );
			}
		}
	}

	/** Keeps the gifts the order still earns, one of each; the rest go. */
	public static function sync( $cart ) {
		if ( self::$busy || self::$adding || ! is_object( $cart ) || ( is_admin() && ! wp_doing_ajax() ) ) {
			return;
		}
		if ( ! array_filter( $cart->cart_contents, array( self::class, 'level_of' ) ) ) {
			return; // every cart without a gift stops here
		}
		self::$busy = true;
		try {
			$earned  = self::allowed() ? self::earned( self::spend( $cart ) ) : array();
			$held    = array();
			$changed = false;
			foreach ( $cart->cart_contents as $key => $item ) {
				$level = self::level_of( $item );
				if ( ! $level ) {
					continue;
				}
				$id = self::line_id( $item );
				// The order moved to another level: a gift that is on that list too stays.
				if ( ! isset( $earned[ $level ] ) && 'yes' !== self::settings()['adds_up'] && $earned ) {
					$level = (int) key( $earned );
				}
				$keep = isset( $earned[ $level ]['gifts'][ $id ] ) && ! isset( $held[ $level ][ $id ] )
					&& count( $held[ $level ] ?? array() ) < $earned[ $level ]['pick'];
				if ( ! $keep ) {
					$cart->remove_cart_item( $key );
					unset( $cart->removed_cart_contents[ $key ] ); // no "undo" for a gift that is no longer earned
					$changed = true;
					continue;
				}
				$held[ $level ][ $id ] = true;
				$cart->cart_contents[ $key ][ self::FLAG ] = $level;
				if ( 1 !== (int) $item['quantity'] ) {
					$cart->set_quantity( $key, 1, false );
					$changed = true;
				}
			}
			if ( $changed ) {
				$cart->calculate_totals();
			}
		} catch ( \Throwable $error ) {
			self::log( $error );
		} finally {
			self::$busy = false;
		}
	}

	public static function editable( $editable, $product, $item = null ) {
		return self::level_of( $item ) ? false : $editable;
	}

	public static function quantity_text( $html, $key, $item = array() ) {
		return self::level_of( $item ) ? '<span>1</span>' : $html;
	}

	/** The checkout: WoodMart puts plus and minus buttons there. */
	public static function checkout_quantity( $html, $item ) {
		return self::level_of( $item ) ? ' <strong class="product-quantity">&times;&nbsp;1</strong>' : $html;
	}

	/** There is nothing to take off a gift, so it must not keep a code on the cart at $0. */
	public static function no_code( $valid, $product, $coupon, $item = null ) {
		return self::level_of( $item ) ? false : $valid;
	}

	/** On the checkout line. */
	public static function line_data( $data, $item ) {
		if ( self::level_of( $item ) ) {
			$data[] = array( 'key' => 'Free gift', 'value' => sprintf( 'Orders of $%d or more', self::level_of( $item ) ) );
		}
		return $data;
	}

	/** On the order: the order screen, packing slip and emails. */
	public static function order_line( $line, $key, $values ) {
		if ( self::level_of( $values ) ) {
			$line->add_meta_data( 'Free gift', sprintf( 'Orders of $%d or more', self::level_of( $values ) ), true );
		}
	}

	/* ------------------------------------------------------ storefront */

	public static function store_api() {
		if ( ! function_exists( 'woocommerce_store_api_register_endpoint_data' ) || ! function_exists( 'woocommerce_store_api_register_update_callback' ) ) {
			return;
		}
		foreach ( array( 'cart' => 'cart_payload', 'cart-item' => 'item_payload' ) as $endpoint => $callback ) {
			woocommerce_store_api_register_endpoint_data( array(
				'endpoint'        => $endpoint,
				'namespace'       => self::NS,
				'data_callback'   => array( self::class, $callback ),
				'schema_callback' => '__return_empty_array',
				'schema_type'     => ARRAY_A,
			) );
		}
		woocommerce_store_api_register_update_callback( array( 'namespace' => self::NS, 'callback' => array( self::class, 'choose' ) ) );
	}

	public static function item_payload( $item ) {
		return array( 'level' => self::level_of( $item ) );
	}

	/** What the storefront shows this shopper: the levels, their gifts and what is chosen. */
	public static function cart_payload() {
		try {
			$cart = WC()->cart;
			if ( ! $cart || ! self::allowed() || ! self::levels() ) {
				return array( 'active' => false );
			}
			$chosen = array();
			foreach ( $cart->cart_contents as $item ) {
				if ( self::level_of( $item ) ) {
					$chosen[ self::level_of( $item ) ][] = self::line_id( $item );
				}
			}
			$spend  = self::spend( $cart );
			$earned = self::earned( $spend );
			$levels = array();
			foreach ( self::levels() as $min => $level ) {
				$levels[] = array(
					'min'     => $min,
					'pick'    => $level['pick'],
					'reached' => $spend >= $min,
					'earned'  => isset( $earned[ $min ] ),
					'chosen'  => $chosen[ $min ] ?? array(),
					'gifts'   => array_values( array_map( array( self::class, 'gift_payload' ), $level['gifts'] ) ),
				);
			}
			return array( 'active' => true, 'spend' => $spend, 'adds_up' => 'yes' === self::settings()['adds_up'], 'levels' => $levels );
		} catch ( \Throwable $error ) {
			self::log( $error );
			return array( 'active' => false );
		}
	}

	private static function gift_payload( $product ) {
		$parent = $product->is_type( 'variation' ) ? wc_get_product( $product->get_parent_id() ) : $product;
		$image  = $product->get_image_id() ? $product->get_image_id() : $parent->get_image_id();
		$size   = array();
		if ( $product->is_type( 'variation' ) ) {
			foreach ( array_keys( $product->get_attributes() ) as $name ) {
				$size[] = $product->get_attribute( $name );
			}
		}
		return array(
			'id'    => $product->get_id(),
			'name'  => html_entity_decode( $parent->get_name(), ENT_QUOTES, 'UTF-8' ),
			'size'  => implode( ' / ', array_filter( $size ) ),
			'image' => $image ? (string) wp_get_attachment_image_url( $image, 'woocommerce_thumbnail' ) : '',
			'price' => (float) wc_get_product( $product->get_id() )->get_price( 'edit' ),
		);
	}

	/** { level, ids }: the gifts wanted at that level, all of them; an empty list takes them out. */
	public static function choose( $data ) {
		if ( ! self::allowed() ) {
			self::refuse( 'Free gifts are not available.' );
		}
		$level = absint( is_array( $data ) ? ( $data['level'] ?? 0 ) : 0 );
		$ids   = array_values( array_unique( array_filter( array_map( 'absint', is_array( $data ) && is_array( $data['ids'] ?? null ) ? $data['ids'] : array() ) ) ) );
		$cart  = WC()->cart;
		$cart->calculate_totals();
		$earned = self::earned( self::spend( $cart ) );
		if ( $ids && ! isset( $earned[ $level ] ) ) {
			self::refuse( sprintf( 'Your order no longer has the gifts for $%d.', $level ) );
		}
		if ( $ids && count( $ids ) > $earned[ $level ]['pick'] ) {
			self::refuse( sprintf( 'You can choose %d here.', $earned[ $level ]['pick'] ) );
		}
		foreach ( $ids as $id ) {
			if ( ! isset( $earned[ $level ]['gifts'][ $id ] ) ) {
				self::refuse( 'That gift is not available. Please choose another.' );
			}
		}

		$before       = $cart->cart_contents;
		$added        = true;
		self::$adding = true; // nothing is re-checked until the swap is complete
		try {
			$held = array();
			foreach ( $before as $key => $item ) {
				if ( self::level_of( $item ) !== $level ) {
					continue;
				}
				if ( in_array( self::line_id( $item ), $ids, true ) ) {
					$held[] = self::line_id( $item );
				} else {
					$cart->remove_cart_item( $key );
					unset( $cart->removed_cart_contents[ $key ] );
				}
			}
			foreach ( array_diff( $ids, $held ) as $id ) {
				$product   = $earned[ $level ]['gifts'][ $id ];
				$variation = $product->is_type( 'variation' );
				$added     = $added && $cart->add_to_cart(
					$variation ? $product->get_parent_id() : $id,
					1,
					$variation ? $id : 0,
					$variation ? $product->get_variation_attributes() : array(),
					array( self::FLAG => $level )
				);
			}
		} catch ( \Throwable $error ) {
			self::log( $error );
			$added = false;
		} finally {
			self::$adding = false;
		}
		wc_clear_notices();
		if ( ! $added ) {
			$cart->set_cart_contents( $before );
		}
		$cart->calculate_totals();
		if ( ! $added ) {
			self::refuse( 'That gift could not be added. Please choose another.' );
		}
	}

	private static function refuse( $message ) {
		throw new \Automattic\WooCommerce\StoreApi\Exceptions\RouteException( 'gift_tiers_refused', $message, 400 );
	}

	private static function log( $error ) {
		wc_get_logger()->warning( $error->getMessage() . ' @' . basename( $error->getFile() ) . ':' . $error->getLine(), array( 'source' => 'gift-tiers' ) );
	}

	/* ----------------------------------------------------------- admin */

	public static function menu() {
		add_submenu_page( 'woocommerce', 'Gift Tiers', 'Gift Tiers', 'manage_woocommerce', self::PAGE, array( self::class, 'screen' ) );
	}

	public static function assets( $hook ) {
		if ( false !== strpos( (string) $hook, self::PAGE ) ) {
			wp_enqueue_style( 'woocommerce_admin_styles' );
			wp_enqueue_script( 'wc-enhanced-select' );
		}
	}

	private static function back( $notice, $error = '' ) {
		if ( '' !== $error ) {
			set_transient( 'gift_tiers_error_' . get_current_user_id(), $error, 60 );
		}
		wp_safe_redirect( add_query_arg( 'gt', $notice, admin_url( 'admin.php?page=' . self::PAGE ) ) );
		exit;
	}

	/** Nothing is saved unless all of it is right. */
	public static function save() {
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_die( 'Not allowed.', '', array( 'response' => 403 ) );
		}
		check_admin_referer( 'gift_tiers_save' );
		$post  = wp_unslash( $_POST ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- each value is checked below
		$tiers = array();
		foreach ( array_slice( (array) ( $post['tiers'] ?? array() ), 0, self::ROWS ) as $row ) {
			$min   = trim( (string) ( $row['min'] ?? '' ) );
			$pick  = trim( (string) ( $row['pick'] ?? '' ) );
			$gifts = array_values( array_unique( array_filter( array_map( 'absint', (array) ( $row['gifts'] ?? array() ) ) ) ) );
			if ( '' === $min ) {
				continue; // an empty row is a level taken out
			}
			if ( ! ctype_digit( $min ) || (int) $min < 1 || (int) $min > 100000 ) {
				self::back( 'error', 'Each level needs a whole dollar amount, for example 250.' );
			}
			if ( isset( $tiers[ (int) $min ] ) ) {
				self::back( 'error', "There are two levels for \${$min}. Keep one." );
			}
			if ( ! ctype_digit( $pick ) || (int) $pick < 1 || (int) $pick > 20 ) {
				self::back( 'error', "At \${$min}, the number of gifts must be from 1 to 20." );
			}
			foreach ( $gifts as $id ) {
				$product = wc_get_product( $id );
				if ( ! $product || ! $product->is_type( array( 'simple', 'variation' ) ) ) {
					self::back( 'error', ( $product ? '"' . $product->get_name() . '"' : "Product {$id}" ) . " at \${$min} has several sizes. Choose one of its sizes." );
				}
			}
			$tiers[ (int) $min ] = array( 'min' => (int) $min, 'pick' => (int) $pick, 'gifts' => $gifts );
		}
		ksort( $tiers );
		$audience = in_array( $post['audience'] ?? '', array( 'off', 'admins', 'all' ), true ) ? $post['audience'] : 'off';
		update_option( self::OPTION, array(
			'audience' => $audience,
			'adds_up'  => empty( $post['adds_up'] ) ? 'no' : 'yes',
			'tiers'    => array_values( $tiers ),
		) );
		self::back( 'saved' );
	}

	public static function screen() {
		$s      = self::settings();
		$notice = isset( $_GET['gt'] ) ? sanitize_key( wp_unslash( $_GET['gt'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$error  = get_transient( 'gift_tiers_error_' . get_current_user_id() );
		delete_transient( 'gift_tiers_error_' . get_current_user_id() );
		?>
		<div class="wrap">
			<h1>Gift Tiers</h1>
			<?php if ( 'error' === $notice && $error ) : ?>
				<div class="notice notice-error"><p><strong>Not saved.</strong> <?php echo esc_html( $error ); ?></p></div>
			<?php elseif ( 'saved' === $notice ) : ?>
				<div class="notice notice-success is-dismissible"><p>Saved. The cart uses it from now on.</p></div>
			<?php endif; ?>
			<p style="max-width:70ch">When an order reaches a level, the customer chooses free gifts from that level's list. What counts is what they pay for products after every discount, without shipping.</p>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="gift_tiers_save">
				<?php wp_nonce_field( 'gift_tiers_save' ); ?>
				<h2>Who has it</h2>
				<?php foreach ( array( 'off' => 'Nobody (off)', 'admins' => 'Administrators only, to look at it on the site', 'all' => 'Every customer' ) as $value => $label ) : ?>
					<p><label><input type="radio" name="audience" value="<?php echo esc_attr( $value ); ?>" <?php checked( $s['audience'], $value ); ?>> <?php echo esc_html( $label ); ?></label></p>
				<?php endforeach; ?>
				<h2>Levels</h2>
				<table class="widefat striped" style="max-width:1000px">
					<thead><tr><th style="width:9em">Spend</th><th style="width:9em">Gifts to choose</th><th>From this list</th></tr></thead>
					<tbody>
					<?php for ( $i = 0; $i < self::ROWS; $i++ ) : $tier = $s['tiers'][ $i ] ?? null; ?>
						<tr>
							<td>$ <input type="number" min="1" step="1" class="small-text" style="width:6em" aria-label="Amount" name="tiers[<?php echo (int) $i; ?>][min]" value="<?php echo esc_attr( $tier ? $tier['min'] : '' ); ?>"></td>
							<td><input type="number" min="1" max="20" step="1" class="small-text" aria-label="Gifts to choose" name="tiers[<?php echo (int) $i; ?>][pick]" value="<?php echo esc_attr( $tier ? $tier['pick'] : '' ); ?>"></td>
							<td><select class="wc-product-search" multiple style="width:100%" name="tiers[<?php echo (int) $i; ?>][gifts][]" data-placeholder="Search for a product or size" data-action="woocommerce_json_search_products_and_variations">
								<?php foreach ( $tier ? $tier['gifts'] : array() as $id ) : $product = wc_get_product( $id ); if ( ! $product ) { continue; } ?>
									<option value="<?php echo (int) $id; ?>" selected><?php echo esc_html( wp_strip_all_tags( $product->get_formatted_name() ) . ( self::available( $id ) ? '' : ' (not available now)' ) ); ?></option>
								<?php endforeach; ?>
							</select></td>
						</tr>
					<?php endfor; ?>
					</tbody>
				</table>
				<p class="description">Empty the amount to take a level out. A level without products is not shown. A gift that is out of stock is left out until it is back.</p>
				<p><label><input type="checkbox" name="adds_up" value="1" <?php checked( 'yes', $s['adds_up'] ); ?>> Levels add up: an order at a higher level also chooses the gifts of the levels below it</label></p>
				<p><button class="button button-primary">Save changes</button></p>
			</form>
		</div>
		<?php
	}

	public static function boot() {
		add_action( 'admin_menu', array( self::class, 'menu' ), 60 );
		add_action( 'admin_enqueue_scripts', array( self::class, 'assets' ) );
		add_action( 'admin_post_gift_tiers_save', array( self::class, 'save' ) );

		add_filter( 'woocommerce_add_cart_item_data', array( self::class, 'reject_outside_flag' ), PHP_INT_MAX );
		add_action( 'woocommerce_before_calculate_totals', array( self::class, 'hide' ), 19, 0 );
		add_action( 'woocommerce_before_calculate_totals', array( self::class, 'unhide' ), 21, 0 );
		add_action( 'woocommerce_before_calculate_totals', array( self::class, 'price' ), PHP_INT_MAX );
		add_action( 'woocommerce_after_calculate_totals', array( self::class, 'sync' ), 1600 );
		add_filter( 'woocommerce_store_api_product_quantity_editable', array( self::class, 'editable' ), 20, 3 );
		add_filter( 'woocommerce_cart_item_quantity', array( self::class, 'quantity_text' ), 250, 3 );
		add_filter( 'woocommerce_checkout_cart_item_quantity', array( self::class, 'checkout_quantity' ), 250, 2 );
		add_filter( 'woocommerce_coupon_is_valid_for_product', array( self::class, 'no_code' ), 99, 4 );
		add_filter( 'woocommerce_get_item_data', array( self::class, 'line_data' ), 30, 2 );
		add_action( 'woocommerce_checkout_create_order_line_item', array( self::class, 'order_line' ), 60, 3 );
		if ( did_action( 'woocommerce_blocks_loaded' ) ) {
			self::store_api();
		} else {
			add_action( 'woocommerce_blocks_loaded', array( self::class, 'store_api' ) );
		}
	}
}

Gift_Tiers::boot();
