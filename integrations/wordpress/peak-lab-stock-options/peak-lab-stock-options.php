<?php
/**
 * Plugin Name: Peak Lab Stock Options
 * Description: One choice per product or size: out of stock, out of stock and in testing, or out of stock with backorders allowed. Keeps the "Notify me" list and emails people once when their size is back. See WooCommerce > Backordered products and WooCommerce > Notify me list.
 * Version: 1.2.0
 * Requires Plugins: woocommerce
 * Requires PHP: 8.0
 *
 * Asked for by Devin on 31 Dec 2026.
 *
 * The choice ("Website stock option", on the product's Inventory tab and on each size)
 *  - Automatic, the default: WooCommerce's own stock settings decide, as before.
 *  - Any other choice wins over them, whatever the stock count says. WooCommerce itself is told, so the cart and the
 *    checkout follow it as well. The stock count and the saved WooCommerce settings are never changed.
 *  - A choice on the product counts for all its sizes. A size with its own choice keeps that one.
 *  - "Backorders allowed" can carry a day it is expected to ship again (Devin, 31 Dec 2026). The day belongs to the
 *    choice: a size with its own choice has its own day. The day after, the choice counts as Automatic, and the next
 *    five minute check takes it away.
 *  - WooCommerce > Backordered products lists them with their day and a button that sets one back to Automatic.
 *
 * What the website reads: the Store API's stock_availability. Its class says "pl-in-testing" for a product in testing,
 * "pl-notify" where people can ask for the email, and "pl-ships-2027-01-15" for the expected day. No route or field of WooCommerce is changed.
 *
 * The list (built the way NextGen Peptides does it)
 *  - POST peaklab/v1/restock, only for the website (NVM Headless Core's own key check).
 *  - Every five minutes the sizes people wait for are looked at. One must be back for SETTLE seconds first: a cancelled
 *    order can put one vial back that is gone again minutes later. Then those who asked first are told, no more people
 *    than there are units. The next ones follow after PAUSE seconds while there is stock.
 *  - "Back" means it can be bought normally. Backorders do not count as back.
 *  - One email per request, sent through WooCommerce's mailer. Nobody is added to a marketing list.
 *
 * Rollback: deactivate. The list stays in its table.
 */

defined( 'ABSPATH' ) || exit;

final class Peak_Lab_Stock_Options {

	const META      = '_pl_stock_option';
	const DATE      = '_pl_stock_date'; // 2027-01-15
	const CHOICES   = array( 'out', 'testing', 'backorder' );
	const PAGE      = 'pl-notify-list';
	const LIST      = 'pl-backordered';
	const DB        = 'pl_stock_options_db';
	const DUE       = 'pl_restock_due'; // size => when the next people may be told
	const CHECK     = 'pl_restock_check';
	const GROUP     = 'peak-lab-stock-options';
	const EVERY     = 300;
	const SETTLE    = 600;
	const PAUSE     = 3600;
	const PER_RUN   = 40;
	const MAX_TRIES = 5;

	public static function boot() {
		// What WooCommerce answers about stock. Late, so no other plugin's answer comes after it. get_backorders() is
		// left alone on purpose: WooCommerce uses it to work out the status it saves.
		foreach ( array( 'woocommerce_product_get_stock_status', 'woocommerce_product_variation_get_stock_status' ) as $hook ) {
			add_filter( $hook, array( self::class, 'stock_status' ), 1000, 2 );
		}
		add_filter( 'woocommerce_product_is_in_stock', array( self::class, 'is_in_stock' ), 1000, 2 );
		add_filter( 'woocommerce_product_backorders_allowed', array( self::class, 'backorders_allowed' ), 1000, 3 );
		add_filter( 'woocommerce_product_backorders_require_notification', array( self::class, 'backorders_notify' ), 1000, 2 );
		add_filter( 'woocommerce_get_availability', array( self::class, 'availability' ), 1000, 2 );

		add_action( 'woocommerce_product_options_inventory_product_data', array( self::class, 'product_field' ) );
		add_action( 'woocommerce_admin_process_product_object', array( self::class, 'save_product' ) );
		add_action( 'woocommerce_variation_options_pricing', array( self::class, 'size_field' ), 10, 3 );
		add_action( 'woocommerce_admin_process_variation_object', array( self::class, 'save_size' ), 10, 2 );
		add_filter( 'woocommerce_admin_stock_html', array( self::class, 'admin_column' ), 10, 2 );
		add_action( 'admin_footer', array( self::class, 'date_script' ) );
		foreach ( array( 'added_post_meta', 'updated_post_meta', 'deleted_post_meta' ) as $event ) {
			add_action( $event, array( self::class, 'date_changed' ), 10, 3 );
		}

		add_action( 'rest_api_init', array( self::class, 'routes' ) );
		add_action( 'admin_init', array( self::class, 'install' ) );
		add_action( 'admin_menu', array( self::class, 'menu' ), 81 );
		add_action( 'admin_post_' . self::LIST, array( self::class, 'back_in_stock' ) );
		add_action( 'action_scheduler_before_process_queue', array( self::class, 'ensure_check' ), 10, 0 );
		add_action( self::CHECK, array( self::class, 'check' ), 10, 0 );
		add_filter( 'wp_privacy_personal_data_exporters', array( self::class, 'exporters' ) );
		add_filter( 'wp_privacy_personal_data_erasers', array( self::class, 'erasers' ) );
	}

	/* ---------------------------------------------------------- the choice */

	private static function labels() {
		return array(
			''          => 'Automatic (follow the stock settings)',
			'out'       => 'Out of stock, no backorders',
			'testing'   => 'Out of stock, in testing, no backorders',
			'backorder' => 'Out of stock, backorders allowed',
		);
	}

	private static function clean( $choice ) {
		return is_string( $choice ) && in_array( $choice, self::CHOICES, true ) ? $choice : '';
	}

	/** A real day as 2027-01-15, else ''. */
	private static function clean_date( $date ) {
		return is_string( $date ) && preg_match( '/^(\d{4})-(\d{2})-(\d{2})$/', $date, $d ) && checkdate( (int) $d[2], (int) $d[3], (int) $d[1] ) ? $date : '';
	}

	/** A choice as it counts today: a backorder is over the day after its day. */
	private static function current( $choice, $date ) {
		$choice = self::clean( $choice );
		$date   = self::clean_date( $date );
		return 'backorder' === $choice && '' !== $date && $date < wp_date( 'Y-m-d' ) ? '' : $choice;
	}

	/** The day a size on backorder is expected to ship again, from the place its choice comes from. '' when none is given. */
	public static function ships( $product ) {
		if ( 'backorder' !== self::choice( $product ) ) {
			return '';
		}
		$own = 'backorder' === self::current( $product->get_meta( self::META ), $product->get_meta( self::DATE ) );
		return self::clean_date( $own ? $product->get_meta( self::DATE ) : get_post_meta( $product->get_parent_id(), self::DATE, true ) );
	}

	private static function readable( $date ) {
		return date_i18n( 'F j, Y', strtotime( $date . ' 12:00:00' ) );
	}

	/** The website is told about a new day as it is about a new choice (plugin Storefront Updates). */
	public static function date_changed( $meta_id, $id, $key ) {
		if ( self::DATE === $key && is_callable( array( 'Storefront_Updates', 'on_meta' ) ) ) {
			Storefront_Updates::on_meta( $meta_id, $id, self::META );
		}
	}

	/** The size's own choice, else the one of its product. '' is automatic. */
	public static function choice( $product ) {
		if ( ! $product instanceof WC_Product ) {
			return '';
		}
		$own = self::current( $product->get_meta( self::META ), $product->get_meta( self::DATE ) );
		if ( '' !== $own || ! $product->is_type( 'variation' ) ) {
			return $own;
		}
		$parent = $product->get_parent_id();
		return self::current( get_post_meta( $parent, self::META, true ), get_post_meta( $parent, self::DATE, true ) );
	}

	public static function stock_status( $status, $product ) {
		$choice = self::choice( $product );
		if ( '' === $choice ) {
			return $status;
		}
		return 'backorder' === $choice ? 'onbackorder' : 'outofstock';
	}

	public static function is_in_stock( $in, $product ) {
		$choice = self::choice( $product );
		return '' === $choice ? $in : 'backorder' === $choice;
	}

	public static function backorders_allowed( $allowed, $id, $product = null ) {
		$choice = self::choice( $product );
		return '' === $choice ? $allowed : 'backorder' === $choice;
	}

	public static function backorders_notify( $notify, $product ) {
		$choice = self::choice( $product );
		return '' === $choice ? $notify : 'backorder' === $choice;
	}

	/** What a visitor sees: 'in', 'backorder', 'out' or 'testing'. */
	public static function state( $product ) {
		$choice = self::choice( $product );
		if ( '' !== $choice ) {
			return $choice;
		}
		if ( ! $product->is_in_stock() ) {
			return 'out';
		}
		// "Allow" without "notify" is sold like any other, as WooCommerce does.
		return $product->is_on_backorder( 1 ) && ( ! $product->managing_stock() || $product->backorders_require_notification() ) ? 'backorder' : 'in';
	}

	public static function availability( $availability, $product ) {
		if ( ! is_array( $availability ) || ! $product instanceof WC_Product ) {
			return $availability;
		}
		$ships = self::ships( $product );
		if ( '' !== $ships ) {
			$availability['availability'] = 'Available on backorder, expected to ship around ' . self::readable( $ships );
			$availability['class']        = trim( ( $availability['class'] ?? '' ) . ' pl-ships-' . $ships );
			return $availability;
		}
		$state = self::state( $product );
		if ( 'out' !== $state && 'testing' !== $state ) {
			return $availability;
		}
		if ( 'testing' === $state ) {
			$availability['availability'] = 'Out of stock, currently in testing';
		}
		$availability['class'] = trim( ( $availability['class'] ?? '' ) . ( 'testing' === $state ? ' pl-in-testing' : '' ) . ' pl-notify' );
		return $availability;
	}

	/* ----------------------------------------------------- product screens */

	public static function product_field() {
		global $product_object;
		if ( ! $product_object instanceof WC_Product ) {
			return;
		}
		echo '<div class="options_group">';
		woocommerce_wp_select(
			array(
				'id'          => self::META,
				'label'       => 'Website stock option',
				'value'       => self::clean( $product_object->get_meta( self::META ) ),
				'options'     => self::labels(),
				'class'       => 'select short pl-stock-choice',
				'desc_tip'    => true,
				'description' => 'Anything but Automatic wins over the stock count, for this product and all its sizes. Set it back to Automatic when it is in stock again: people on the Notify me list then get their email.',
			)
		);
		self::date_field( self::DATE, self::DATE, $product_object->get_meta( self::META ), $product_object->get_meta( self::DATE ), '' );
		echo '</div>';
	}

	private static function date_field( $id, $name, $choice, $date, $wrapper ) {
		woocommerce_wp_text_input(
			array(
				'id'            => $id,
				'name'          => $name,
				'type'          => 'date',
				'label'         => 'Expected to ship again',
				'value'         => self::clean_date( $date ),
				'wrapper_class' => trim( $wrapper . ' pl-stock-date' . ( 'backorder' === $choice ? '' : ' pl-off' ) ),
				'desc_tip'      => true,
				'description'   => 'Optional. Customers see "expected to ship around" this day. The day after, this product goes back to Automatic by itself.',
			)
		);
	}

	/** The day is only asked for where backorders are allowed. */
	public static function date_script() {
		$screen = get_current_screen();
		if ( ! $screen || 'product' !== $screen->id ) {
			return;
		}
		echo '<style>.pl-stock-date.pl-off{display:none!important}</style>';
		echo "<script>jQuery(document).on('change','.pl-stock-choice',function(){jQuery(this).closest('.form-field').next('.pl-stock-date').toggleClass('pl-off',this.value!=='backorder')});</script>";
	}

	public static function save_product( $product ) {
		if ( isset( $_POST[ self::META ] ) ) { // phpcs:ignore WordPress.Security.NonceVerification -- WooCommerce checked it.
			self::keep( $product, wp_unslash( $_POST[ self::META ] ), wp_unslash( $_POST[ self::DATE ] ?? '' ) ); // phpcs:ignore
		}
	}

	public static function size_field( $loop, $data, $post ) {
		$labels     = self::labels();
		$labels[''] = 'Automatic (as the product, or the stock settings)';
		woocommerce_wp_select(
			array(
				'id'            => 'pl_stock_option_' . $loop,
				'name'          => 'pl_stock_option[' . $loop . ']',
				'label'         => 'Website stock option',
				'value'         => self::clean( get_post_meta( $post->ID, self::META, true ) ),
				'options'       => $labels,
				'class'         => 'select short pl-stock-choice',
				'wrapper_class' => 'form-row form-row-full',
			)
		);
		self::date_field( 'pl_stock_date_' . $loop, 'pl_stock_date[' . $loop . ']', get_post_meta( $post->ID, self::META, true ), get_post_meta( $post->ID, self::DATE, true ), 'form-row form-row-full' );
	}

	public static function save_size( $variation, $i ) {
		if ( isset( $_POST['pl_stock_option'][ $i ] ) ) { // phpcs:ignore
			self::keep( $variation, wp_unslash( $_POST['pl_stock_option'][ $i ] ), wp_unslash( $_POST['pl_stock_date'][ $i ] ?? '' ) ); // phpcs:ignore
		}
	}

	private static function keep( $product, $choice, $date = '' ) {
		$choice = self::clean( $choice );
		$date   = 'backorder' === $choice ? self::clean_date( $date ) : '';
		$date   = $date < wp_date( 'Y-m-d' ) ? '' : $date; // A day that is already over is a slip, not a wish to end it.
		if ( '' === $date ) {
			$product->delete_meta_data( self::DATE );
		} else {
			$product->update_meta_data( self::DATE, $date );
		}
		if ( '' === $choice ) {
			$product->delete_meta_data( self::META );
		} else {
			$product->update_meta_data( self::META, $choice );
		}
	}

	/** The Stock column of the product list. */
	public static function admin_column( $html, $product ) {
		$choice = self::choice( $product );
		$ships  = self::ships( $product );
		return '' === $choice ? $html : '<mark class="' . ( 'backorder' === $choice ? 'onbackorder' : 'outofstock' ) . '">' . esc_html( self::labels()[ $choice ] ) . '</mark>' . ( '' === $ships ? '' : '<br><small>Ships around ' . esc_html( self::readable( $ships ) ) . '</small>' );
	}

	/* ------------------------------------------------------------ the list */

	private static function table() {
		global $wpdb;
		return $wpdb->prefix . 'pl_restock';
	}

	public static function install() {
		if ( '1' === get_option( self::DB ) ) {
			return;
		}
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		dbDelta(
			'CREATE TABLE ' . self::table() . " (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			product_id bigint(20) unsigned NOT NULL,
			item_id bigint(20) unsigned NOT NULL,
			email varchar(190) NOT NULL,
			status varchar(12) NOT NULL DEFAULT 'waiting',
			tries tinyint(3) unsigned NOT NULL DEFAULT 0,
			asked_at datetime NOT NULL,
			told_at datetime DEFAULT NULL,
			PRIMARY KEY  (id),
			UNIQUE KEY item_email (item_id,email),
			KEY status_item (status,item_id)
			) " . $wpdb->get_charset_collate() . ';'
		);
		if ( self::table() === $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( self::table() ) ) ) ) {
			update_option( self::DB, '1' );
		}
	}

	public static function routes() {
		if ( ! class_exists( 'NVM_Headless_Bridge' ) ) {
			return; // No key check, no route.
		}
		register_rest_route(
			'peaklab/v1',
			'/restock',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'ask' ),
				'permission_callback' => array( 'NVM_Headless_Bridge', 'rest_permission' ),
			)
		);
	}

	private static function visible( $product ) {
		if ( ! $product instanceof WC_Product || 'publish' !== get_post_status( $product->get_id() ) ) {
			return false;
		}
		return ! $product->is_type( 'variation' ) || 'publish' === get_post_status( $product->get_parent_id() );
	}

	/** Someone wants to be told. */
	public static function ask( WP_REST_Request $request ) {
		global $wpdb;
		$email = strtolower( trim( (string) $request->get_param( 'email' ) ) );
		if ( strlen( $email ) > 190 || ! is_email( $email ) ) {
			return new WP_Error( 'pl_restock_email', 'Enter a valid email address.', array( 'status' => 400 ) );
		}
		$page = absint( $request->get_param( 'product_id' ) );
		$item = absint( $request->get_param( 'variation_id' ) );
		$item = $item ? $item : $page;
		$size = wc_get_product( $item );
		if ( ! self::visible( $size ) || $size->is_type( 'variable' ) || $page !== ( $size->is_type( 'variation' ) ? $size->get_parent_id() : $item ) ) {
			return new WP_Error( 'pl_restock_product', 'This product is not available.', array( 'status' => 404 ) );
		}
		if ( ! in_array( self::state( $size ), array( 'out', 'testing' ), true ) ) {
			return new WP_Error( 'pl_restock_back', 'This size can be ordered now.', array( 'status' => 409 ) );
		}
		self::install();
		// Asking twice keeps the first place. Someone who was told before waits again.
		$done = $wpdb->query(
			$wpdb->prepare(
				'INSERT INTO ' . self::table() . " (product_id, item_id, email, status, tries, asked_at) VALUES (%d, %d, %s, 'waiting', 0, %s)
				ON DUPLICATE KEY UPDATE asked_at = IF(status = 'waiting', asked_at, VALUES(asked_at)), status = 'waiting', tries = 0, told_at = NULL",
				$page,
				$item,
				$email,
				current_time( 'mysql', true )
			)
		);
		if ( false === $done ) {
			return new WP_Error( 'pl_restock_save', 'Not saved.', array( 'status' => 500 ) );
		}
		self::ensure_check();
		return rest_ensure_response( array( 'ok' => true ) );
	}

	/* ----------------------------------------------------------- the email */

	public static function ensure_check() {
		if ( '1' === get_option( self::DB ) && function_exists( 'as_has_scheduled_action' ) && ! as_has_scheduled_action( self::CHECK, null, self::GROUP ) ) {
			as_schedule_single_action( time() + self::EVERY, self::CHECK, array(), self::GROUP, true );
		}
	}

	/** Units that can be bought now, without what unpaid checkouts hold. PHP_INT_MAX when they are not counted. */
	private static function units( $product ) {
		if ( ! self::visible( $product ) || 'in' !== self::state( $product ) || ! $product->is_purchasable() || (float) $product->get_price() <= 0 ) {
			return 0;
		}
		if ( ! $product->managing_stock() || $product->backorders_allowed() ) {
			return PHP_INT_MAX;
		}
		return max( 0, (int) $product->get_stock_quantity() - (int) wc_get_held_stock_quantity( $product ) );
	}

	/** Products and sizes with their own "backorders allowed". */
	private static function backordered() {
		global $wpdb;
		$ids = $wpdb->get_col( $wpdb->prepare( "SELECT m.post_id FROM {$wpdb->postmeta} m JOIN {$wpdb->posts} p ON p.ID = m.post_id WHERE m.meta_key = %s AND m.meta_value = 'backorder' AND p.post_type IN ('product','product_variation') AND p.post_status <> 'trash'", self::META ) );
		return array_filter( array_map( 'wc_get_product', array_unique( $ids ) ) );
	}

	/** Back to Automatic. Only our own two fields are touched. */
	private static function release( $product ) {
		$product->delete_meta_data( self::META );
		$product->delete_meta_data( self::DATE );
		$product->save_meta_data();
		wc_delete_product_transients( $product->get_parent_id() ? $product->get_parent_id() : $product->get_id() );
	}

	public static function check() {
		global $wpdb;
		foreach ( self::backordered() as $product ) {
			if ( '' === self::current( 'backorder', $product->get_meta( self::DATE ) ) ) {
				self::release( $product );
			}
		}
		$table = self::table();
		$items = array_map( 'intval', $wpdb->get_col( "SELECT DISTINCT item_id FROM {$table} WHERE status = 'waiting'" ) );
		$old   = (array) get_option( self::DUE, array() );
		$due   = array();
		$left  = self::PER_RUN;
		foreach ( $items as $item ) {
			$product = wc_get_product( $item );
			$units   = $product ? self::units( $product ) : 0;
			if ( $units < 1 ) {
				continue; // Not back, or gone again: the next return starts a new wait.
			}
			$at = (int) ( $old[ $item ] ?? 0 );
			if ( ! $at ) {
				$due[ $item ] = time() + self::SETTLE;
				continue;
			}
			$due[ $item ] = $at;
			if ( time() < $at || $left < 1 ) {
				continue;
			}
			$count = min( $units, $left );
			$left -= self::tell( $product, $count );
			// Few units: the next people wait. Plenty: the rest follow in the next run.
			$due[ $item ] = PHP_INT_MAX === $units ? time() : time() + self::PAUSE;
		}
		if ( $due !== $old ) {
			update_option( self::DUE, $due, false );
		}
	}

	/** Emails those who asked first. Returns how many were tried. */
	private static function tell( $product, $count ) {
		global $wpdb;
		$table = self::table();
		$rows  = $wpdb->get_results( $wpdb->prepare( "SELECT id, email, tries FROM {$table} WHERE status = 'waiting' AND item_id = %d ORDER BY asked_at, id LIMIT %d", $product->get_id(), $count ) );
		foreach ( $rows as $row ) {
			// Marked before sending: a run that stops half way can never email someone twice.
			if ( ! $wpdb->query( $wpdb->prepare( "UPDATE {$table} SET status = 'sending', tries = tries + 1 WHERE id = %d AND status = 'waiting'", $row->id ) ) ) {
				continue;
			}
			$sent = false;
			try {
				$sent = self::email( $row->email, $product );
			} catch ( \Throwable $e ) {
				wc_get_logger()->warning( 'Back in stock email #' . $row->id . ': ' . $e->getMessage(), array( 'source' => self::GROUP ) );
			}
			$status = $sent ? 'told' : ( $row->tries + 1 >= self::MAX_TRIES ? 'failed' : 'waiting' );
			$wpdb->update( $table, array( 'status' => $status, 'told_at' => $sent ? current_time( 'mysql', true ) : null ), array( 'id' => $row->id ) );
		}
		return count( $rows );
	}

	private static function size( $product ) {
		if ( ! $product->is_type( 'variation' ) ) {
			return '';
		}
		$values = array();
		foreach ( $product->get_attributes() as $name => $value ) {
			if ( '' === (string) $value ) {
				continue;
			}
			$term     = taxonomy_exists( $name ) ? get_term_by( 'slug', $value, $name ) : false;
			$values[] = $term ? $term->name : $value;
		}
		return implode( ' / ', $values );
	}

	private static function name( $product ) {
		$page = $product->is_type( 'variation' ) ? wc_get_product( $product->get_parent_id() ) : $product;
		$name = $page ? html_entity_decode( wp_strip_all_tags( $page->get_name() ), ENT_QUOTES, 'UTF-8' ) : '#' . $product->get_id();
		return trim( $name . ' ' . self::size( $product ) );
	}

	/** The size on the website, which opens on it. */
	private static function link( $product ) {
		$base = untrailingslashit( (string) get_option( 'nvm_bridge_frontend_url', '' ) );
		$slug = get_post_field( 'post_name', $product->is_type( 'variation' ) ? $product->get_parent_id() : $product->get_id() );
		$size = strtolower( preg_replace( '/\s+/', '', self::size( $product ) ) );
		return ( $base ? $base : home_url() ) . '/product/' . $slug . ( '' === $size ? '' : '?size=' . rawurlencode( $size ) );
	}

	private static function email( $to, $product ) {
		$name  = self::name( $product );
		$image = wp_get_attachment_image_url( $product->get_image_id(), 'woocommerce_single' );
		$link  = self::link( $product );
		$body  = '<p>You asked us to tell you when <strong>' . esc_html( $name ) . '</strong> is back. It can be ordered again now.</p>';
		if ( $image ) {
			$body .= '<p style="text-align:center"><a href="' . esc_url( $link ) . '"><img src="' . esc_url( $image ) . '" alt="' . esc_attr( $name ) . '" width="240" style="width:240px;max-width:100%;height:auto;border-radius:16px"></a></p>';
		}
		$body .= '<p style="text-align:center"><a href="' . esc_url( $link ) . '" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#0b1530;color:#ffffff;font-weight:bold;text-decoration:none">View ' . esc_html( $name ) . '</a></p>';
		$body .= '<p style="font-size:13px;color:#666666">Stock can be limited, and we cannot hold a vial for you. This is the one email you asked for. You were not added to a mailing list.</p>';
		$mailer = WC()->mailer();
		return (bool) $mailer->send( $to, $name . ' is back in stock', $mailer->wrap_message( 'Back in stock', $body ) );
	}

	/* ----------------------------------------------------------- the pages */

	public static function menu() {
		add_submenu_page( 'woocommerce', 'Backordered products', 'Backordered products', 'manage_woocommerce', self::LIST, array( self::class, 'backorder_screen' ) );
		add_submenu_page( 'woocommerce', 'Notify me list', 'Notify me list', 'manage_woocommerce', self::PAGE, array( self::class, 'screen' ) );
	}

	/** A name for the list: the size, or that the choice counts for all sizes. */
	private static function row_name( $product ) {
		return self::name( $product ) . ( $product->is_type( 'variable' ) ? ' (all sizes)' : '' );
	}

	public static function backorder_screen() {
		$today = wp_date( 'Y-m-d' );
		$rows  = array();
		foreach ( self::backordered() as $product ) {
			$date   = self::clean_date( $product->get_meta( self::DATE ) );
			$rows[] = array( '' === $date ? '9999' : $date, self::row_name( $product ), $date, $product );
		}
		usort( $rows, static function ( $a, $b ) {
			return array( $a[0], $a[1] ) <=> array( $b[0], $b[1] );
		} );
		echo '<div class="wrap"><h1>Backordered products</h1>';
		$done = isset( $_GET['done'] ) ? wc_get_product( absint( $_GET['done'] ) ) : null; // phpcs:ignore WordPress.Security.NonceVerification -- Only shows a message.
		if ( $done ) {
			$words = array( 'in' => 'It is on sale as usual.', 'backorder' => 'It is still on backorder, because of its product or its WooCommerce stock settings.', 'out' => 'Its stock settings say it is out of stock.', 'testing' => 'Its product is set to in testing.' );
			$state = self::state( $done );
			echo '<div class="notice notice-' . ( 'in' === $state ? 'success' : 'warning' ) . '"><p><strong>' . esc_html( self::row_name( $done ) ) . '</strong> is back to Automatic. ' . esc_html( $words[ $state ] ) . '</p></div>';
		}
		echo '<p>Products and sizes with the website stock option "Out of stock, backorders allowed". The day after the estimated ship date, they go back to Automatic by themselves. If new stock is late, please move the date before then.</p>';
		if ( ! $rows ) {
			echo '<p>Nothing is set to backorder.</p></div>';
			return;
		}
		echo '<table class="widefat striped" style="max-width:900px"><thead><tr><th>Product</th><th>Estimated ship date</th><th>Reset to default</th></tr></thead><tbody>';
		foreach ( $rows as list( , $name, $date, $product ) ) {
			$edit = get_edit_post_link( $product->get_parent_id() ? $product->get_parent_id() : $product->get_id() );
			$day  = '' === $date ? 'No date' : self::readable( $date ) . ( $date === $today ? ' (today)' : ( $date < $today ? ' (passed)' : '' ) );
			echo '<tr><td><a href="' . esc_url( (string) $edit ) . '">' . esc_html( $name ) . '</a></td><td>' . esc_html( $day ) . '</td><td><form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
			echo '<input type="hidden" name="action" value="' . esc_attr( self::LIST ) . '"><input type="hidden" name="item" value="' . (int) $product->get_id() . '">';
			wp_nonce_field( self::LIST . $product->get_id(), '_wpnonce', false );
			echo '<button class="button" aria-label="' . esc_attr( $name . ' is back in stock' ) . '">Back in stock</button></form></td></tr>';
		}
		echo '</tbody></table></div>';
	}

	/** The button of the list. */
	public static function back_in_stock() {
		$id = absint( $_POST['item'] ?? 0 ); // phpcs:ignore WordPress.Security.NonceVerification -- Checked below.
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_die( 'Not allowed.', '', array( 'response' => 403 ) );
		}
		check_admin_referer( self::LIST . $id );
		$product = wc_get_product( $id );
		if ( $product && 'backorder' === self::clean( $product->get_meta( self::META ) ) ) {
			self::release( $product );
		}
		wp_safe_redirect( admin_url( 'admin.php?page=' . self::LIST . '&done=' . $id ) );
		exit;
	}

	public static function screen() {
		global $wpdb;
		$table  = self::table();
		$words  = array( 'waiting' => 'Waiting', 'sending' => 'Being sent', 'told' => 'Emailed', 'failed' => 'Email failed' );
		$states = array( 'in' => 'In stock', 'backorder' => 'Backorders allowed', 'out' => 'Out of stock', 'testing' => 'In testing' );
		$when   = static function ( $utc ) {
			return $utc ? get_date_from_gmt( $utc, 'j M Y, H:i' ) : '';
		};
		$label  = static function ( $id ) {
			$product = wc_get_product( $id );
			return $product ? self::name( $product ) : 'Deleted product #' . $id;
		};
		echo '<div class="wrap"><h1>Notify me list</h1><p>People who asked for an email when a sold out product is back. They are emailed once, about 10 to 15 minutes after it can be ordered again, first come first served.</p>';
		$sizes = $wpdb->get_results( "SELECT item_id, SUM(status = 'waiting') waiting, SUM(status = 'told') told FROM {$table} GROUP BY item_id ORDER BY waiting DESC, told DESC LIMIT 200" );
		if ( ! $sizes ) {
			echo '<p>Nobody has asked yet.</p></div>';
			return;
		}
		echo '<h2>By product</h2><table class="widefat striped" style="max-width:900px"><thead><tr><th>Product</th><th>Now</th><th>Waiting</th><th>Emailed</th></tr></thead><tbody>';
		foreach ( $sizes as $row ) {
			$product = wc_get_product( $row->item_id );
			echo '<tr><td>' . esc_html( $label( $row->item_id ) ) . '</td><td>' . esc_html( $product ? $states[ self::state( $product ) ] : '' ) . '</td><td>' . (int) $row->waiting . '</td><td>' . (int) $row->told . '</td></tr>';
		}
		echo '</tbody></table><h2>Latest 200 requests</h2><table class="widefat striped" style="max-width:900px"><thead><tr><th>Email</th><th>Product</th><th>Asked</th><th>Status</th></tr></thead><tbody>';
		foreach ( $wpdb->get_results( "SELECT * FROM {$table} ORDER BY asked_at DESC, id DESC LIMIT 200" ) as $row ) {
			echo '<tr><td>' . esc_html( $row->email ) . '</td><td>' . esc_html( $label( $row->item_id ) ) . '</td><td>' . esc_html( $when( $row->asked_at ) ) . '</td><td>' . esc_html( trim( ( $words[ $row->status ] ?? $row->status ) . ' ' . $when( $row->told_at ) ) ) . '</td></tr>';
		}
		echo '</tbody></table></div>';
	}

	/* ----------------------------- WordPress's own personal data requests */

	public static function exporters( $list ) {
		$list[ self::GROUP ] = array( 'exporter_friendly_name' => 'Notify me list', 'callback' => array( self::class, 'export' ) );
		return $list;
	}

	public static function export( $email ) {
		global $wpdb;
		$data = array();
		if ( '1' === get_option( self::DB ) ) {
			foreach ( $wpdb->get_results( $wpdb->prepare( 'SELECT * FROM ' . self::table() . ' WHERE email = %s', strtolower( $email ) ) ) as $row ) {
				$data[] = array(
					'group_id'    => self::GROUP,
					'group_label' => 'Notify me list',
					'item_id'     => 'restock-' . $row->id,
					'data'        => array( array( 'name' => 'Product', 'value' => (string) $row->item_id ), array( 'name' => 'Asked', 'value' => $row->asked_at ), array( 'name' => 'Status', 'value' => $row->status ) ),
				);
			}
		}
		return array( 'data' => $data, 'done' => true );
	}

	public static function erasers( $list ) {
		$list[ self::GROUP ] = array( 'eraser_friendly_name' => 'Notify me list', 'callback' => array( self::class, 'erase' ) );
		return $list;
	}

	public static function erase( $email ) {
		global $wpdb;
		$gone = '1' === get_option( self::DB ) ? (int) $wpdb->delete( self::table(), array( 'email' => strtolower( $email ) ) ) : 0;
		return array( 'items_removed' => $gone > 0, 'items_retained' => false, 'messages' => array(), 'done' => true );
	}
}

Peak_Lab_Stock_Options::boot();
