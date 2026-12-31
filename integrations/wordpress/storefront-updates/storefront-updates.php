<?php
/**
 * Plugin Name: Storefront Updates
 * Description: Tells the website at once when something it shows changes here: products, prices, pictures, stock, certificates, posts, pages, the sale banner. See WooCommerce > Website updates.
 * Version: 1.0.1
 * Requires Plugins: woocommerce
 *
 * Built the way NextGen Peptides does it (Nextgen Commerce, modules/revalidation.php). The same file runs on Peak Lab
 * and StrikePoint; it is kept in both repositories.
 *
 * The website keeps a copy of what it shows and reads it again every few minutes. This plugin sends it one short
 * message, POST {website}/api/revalidate, when a change is saved, and the website reads that part again. When a message
 * is lost nothing breaks: the timed reading stays.
 *
 *  - Only what the website shows counts: name, text, address, price, sale, pictures, sizes, categories, visibility,
 *    in stock or sold out. Saving without a change, or a sale that only lowers the count, sends nothing.
 *  - Changes are collected and sent once, at the end of the request and after the answer has gone out, so neither a
 *    save in WordPress nor a customer's order waits for it. A bulk edit of 40 products is one message.
 *  - The message carries no store data, only which part changed and the products' addresses.
 *  - The website's address and the key are those of NVM Headless Core (WooCommerce > Headless Core). The key itself is
 *    never sent: the header holds a value worked out from it, which the website works out as well.
 *
 * Writes nothing but its last result, in one option. Rollback: deactivate.
 */

defined( 'ABSPATH' ) || exit;

final class Storefront_Updates {

	const OPT_LAST     = 'storefront_updates_last';
	const PAGE         = 'storefront-updates';
	const HEADER       = 'X-Revalidate-Secret';
	const PURPOSE      = 'storefront-updates';
	const AREAS        = array( 'catalog', 'coas', 'posts', 'pages', 'banner' );
	/** More than this in one request is "the catalogue": no list of products is sent. */
	const MAX_PRODUCTS = 20;

	/** Product details the website shows. WordPress reports these only when the value really changes. */
	const PRODUCT_META = array(
		'_price', '_regular_price', '_sale_price', '_sku', '_stock_status', '_backorders', '_thumbnail_id',
		'_product_image_gallery', '_product_attributes', '_default_attributes', '_pl_stock_option',
	);
	const POST_FIELDS  = array( 'post_title', 'post_content', 'post_excerpt', 'post_name', 'post_status', 'post_parent', 'menu_order' );

	/** Settings the website shows: pack discounts and free gifts. The theme's header (whb_…) holds the banner. */
	const CATALOG_OPTIONS = array( 'strikepoint_deals', 'gift_tiers' );

	/** The batch plugins of the two shops save to their own tables, from these forms. */
	const BATCH_FORMS = array( 'save_batch', 'delete_batch', 'activate_batch', 'resync_certificates' );

	/** @var array<string, true> */
	private static $areas = array();
	/** @var array<int, string> product id => address */
	private static $products = array();

	public static function boot() {
		add_action( 'transition_post_status', array( self::class, 'on_status' ), 10, 3 );
		add_action( 'post_updated', array( self::class, 'on_post' ), 10, 3 );
		add_action( 'before_delete_post', array( self::class, 'on_delete' ), 10, 1 );
		foreach ( array( 'added_post_meta', 'updated_post_meta', 'deleted_post_meta' ) as $event ) {
			add_action( $event, array( self::class, 'on_meta' ), 10, 3 );
		}
		add_action( 'set_object_terms', array( self::class, 'on_terms' ), 10, 6 );
		add_action( 'edited_term', array( self::class, 'on_term' ), 10, 3 );
		foreach ( array( 'added_option', 'updated_option', 'deleted_option' ) as $event ) {
			add_action( $event, array( self::class, 'on_option' ), 10, 1 );
		}
		foreach ( array( 'pl_bv_', 'sp_bv_' ) as $shop ) {
			foreach ( self::BATCH_FORMS as $form ) {
				add_action( 'admin_post_' . $shop . $form, array( self::class, 'on_batch' ), 1, 0 );
			}
		}
		add_action( 'admin_menu', array( self::class, 'menu' ), 80 );
		add_action( 'admin_post_' . self::PAGE, array( self::class, 'refresh_now' ) );
	}

	/* ---------------------------------------------------------- what changed */

	private static function area_of( $type ) {
		$areas = array(
			'product'           => 'catalog',
			'product_variation' => 'catalog',
			'sp_coa'            => 'coas',
			'post'              => 'posts',
			'page'              => 'pages',
			'shop_coupon'       => 'banner',
		);
		return $areas[ $type ] ?? '';
	}

	public static function on_status( $new, $old, $post ) {
		if ( $new !== $old && ( 'publish' === $new || 'publish' === $old ) ) {
			self::mark_post( $post );
		}
	}

	public static function on_post( $id, $after, $before ) {
		if ( 'publish' !== $after->post_status && 'publish' !== $before->post_status ) {
			return;
		}
		foreach ( self::POST_FIELDS as $field ) {
			if ( $after->$field !== $before->$field ) {
				self::mark_post( $after );
				return;
			}
		}
	}

	public static function on_delete( $id ) {
		$post = get_post( $id );
		if ( $post && 'publish' === $post->post_status ) {
			self::mark_post( $post );
		}
	}

	public static function on_meta( $meta_id, $id, $key ) {
		$key    = (string) $key;
		$coupon = 'date_expires' === $key;
		$listed = in_array( $key, self::PRODUCT_META, true ) || 0 === strpos( $key, 'attribute_' );
		if ( ! $coupon && ! $listed ) {
			return;
		}
		$post = get_post( $id );
		if ( ! $post || 'publish' !== $post->post_status ) {
			return;
		}
		$product = in_array( $post->post_type, array( 'product', 'product_variation' ), true );
		$picture = '_thumbnail_id' === $key && 'post' === $post->post_type;
		if ( $coupon ? 'shop_coupon' === $post->post_type : ( $product || $picture ) ) {
			self::mark_post( $post );
		}
	}

	/** Categories, tags, sizes, and hidden or sold out (WooCommerce keeps those as terms too). */
	public static function on_terms( $id, $terms, $new, $taxonomy, $append = false, $old = array() ) {
		$new = array_map( 'intval', (array) $new );
		$old = array_map( 'intval', (array) $old );
		if ( $append ? ! array_diff( $new, $old ) : ( ! array_diff( $new, $old ) && ! array_diff( $old, $new ) ) ) {
			return;
		}
		$post = get_post( $id );
		if ( $post && 'publish' === $post->post_status && in_array( $post->post_type, array( 'product', 'post' ), true ) ) {
			self::mark_post( $post );
		}
	}

	/** A category or size was renamed. */
	public static function on_term( $id, $tt_id, $taxonomy ) {
		if ( 'product_cat' === $taxonomy || 0 === strpos( $taxonomy, 'pa_' ) ) {
			self::mark( 'catalog' );
		} elseif ( 'category' === $taxonomy || 'post_tag' === $taxonomy ) {
			self::mark( 'posts' );
		}
	}

	public static function on_option( $name ) {
		if ( in_array( $name, self::CATALOG_OPTIONS, true ) ) {
			self::mark( 'catalog' );
		} elseif ( 0 === strpos( (string) $name, 'whb_' ) ) {
			self::mark( 'banner' );
		}
	}

	public static function on_batch() {
		self::mark( 'coas' );
	}

	/** Is this the code the theme's header advertises? The shops make coupons all day (store credit): those do not count. */
	private static function in_banner( $code ) {
		$header = get_option( 'whb_' . get_option( 'whb_main_header', '' ) );
		return '' !== (string) $code && $header && false !== stripos( (string) wp_json_encode( $header ), (string) $code );
	}

	private static function mark_post( $post ) {
		$area = self::area_of( $post->post_type );
		if ( '' === $area || ( 'shop_coupon' === $post->post_type && ! self::in_banner( $post->post_title ) ) ) {
			return;
		}
		// the certificate library is a page on WordPress
		if ( 'page' === $post->post_type && 'certificate-of-analysis' === $post->post_name ) {
			$area = 'coas';
		}
		if ( 'catalog' === $area ) {
			$product = 'product_variation' === $post->post_type ? get_post( $post->post_parent ) : $post;
			if ( ! $product || 'product' !== $product->post_type ) {
				return;
			}
			self::$products[ (int) $product->ID ] = str_replace( '__trashed', '', (string) $product->post_name );
		}
		self::mark( $area );
	}

	private static function mark( $area ) {
		if ( ! self::$areas ) {
			add_action( 'shutdown', array( self::class, 'flush' ), PHP_INT_MAX, 0 );
		}
		self::$areas[ $area ] = true;
	}

	/* ------------------------------------------------------------- the message */

	private static function target() {
		$base = untrailingslashit( (string) get_option( 'nvm_bridge_frontend_url', '' ) );
		return 0 === strpos( $base, 'https://' ) ? $base . '/api/revalidate' : '';
	}

	private static function secret() {
		$key = (string) get_option( 'nvm_bridge_secret', '' );
		return strlen( $key ) >= 32 ? hash_hmac( 'sha256', self::PURPOSE, $key ) : '';
	}

	/** Everything this request changed, as one message. */
	public static function flush() {
		$body = array( 'areas' => array_keys( self::$areas ) );
		if ( self::$products && count( self::$products ) <= self::MAX_PRODUCTS ) {
			$body['products'] = array_values( array_filter( self::$products ) );
		}
		self::$areas    = array();
		self::$products = array();
		if ( $body['areas'] ) {
			self::send( $body, self::answer_first() );
		}
	}

	/** Gives the visitor their page before the website is told. False where the server cannot do that. */
	private static function answer_first() {
		foreach ( array( 'fastcgi_finish_request', 'litespeed_finish_request' ) as $finish ) {
			if ( function_exists( $finish ) ) {
				if ( PHP_SESSION_ACTIVE === session_status() ) {
					session_write_close();
				}
				$finish();
				return true;
			}
		}
		return false;
	}

	/** $wait: hear the website's answer. Without it the message is sent and its result is not known. */
	private static function send( $body, $wait ) {
		$url    = self::target();
		$secret = self::secret();
		$last   = array( 'at' => time(), 'areas' => $body['areas'], 'products' => count( $body['products'] ?? array() ), 'ok' => false, 'status' => 0, 'error' => '' );
		if ( '' === $url || '' === $secret ) {
			$last['error'] = 'The website address or key is missing in WooCommerce > Headless Core.';
		} else {
			$answer = wp_remote_post(
				$url,
				array(
					'blocking'    => $wait,
					'timeout'     => $wait ? 10 : 2,
					'redirection' => 0,
					'headers'     => array( 'Content-Type' => 'application/json', self::HEADER => $secret ),
					'body'        => wp_json_encode( $body ),
				)
			);
			if ( is_wp_error( $answer ) ) {
				$last['error'] = $answer->get_error_message();
			} elseif ( $wait ) {
				$last['status'] = (int) wp_remote_retrieve_response_code( $answer );
				$last['ok']     = 200 === $last['status'];
			} else {
				$last['ok'] = true;
			}
		}
		update_option( self::OPT_LAST, $last, false );
		return $last;
	}

	/* --------------------------------------------------------------- the page */

	public static function menu() {
		add_submenu_page( 'woocommerce', 'Website updates', 'Website updates', 'manage_woocommerce', self::PAGE, array( self::class, 'screen' ) );
	}

	/** The button: everything is read again. */
	public static function refresh_now() {
		if ( ! current_user_can( 'manage_woocommerce' ) ) {
			wp_die( 'Not allowed.', '', array( 'response' => 403 ) );
		}
		check_admin_referer( self::PAGE );
		self::send( array( 'areas' => self::AREAS ), true );
		wp_safe_redirect( admin_url( 'admin.php?page=' . self::PAGE ) );
		exit;
	}

	public static function screen() {
		$last  = get_option( self::OPT_LAST );
		$names = array( 'catalog' => 'products', 'coas' => 'certificates', 'posts' => 'blog posts', 'pages' => 'pages', 'banner' => 'sale banner' );
		echo '<div class="wrap"><h1>Website updates</h1>';
		echo '<p>When you change a product, price, picture, stock status, certificate, post, page or the sale banner here, the website is told at once and shows it within a few seconds.</p>';
		if ( is_array( $last ) ) {
			$what = implode( ', ', array_intersect_key( $names, array_flip( (array) $last['areas'] ) ) );
			echo '<p><strong>Last update:</strong> ' . esc_html( wp_date( 'j M Y, H:i:s', (int) $last['at'] ) . ' (' . $what . ')' ) . '<br>';
			if ( $last['ok'] ) {
				echo '<strong style="color:#008a20">The website was told.</strong>';
			} else {
				echo '<strong style="color:#b32d2e">The website did not take it (' . esc_html( $last['error'] ? $last['error'] : 'answer ' . $last['status'] ) . ').</strong> It still updates by itself within a few minutes.';
			}
			echo '</p>';
		} else {
			echo '<p>No change has been sent yet.</p>';
		}
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="' . esc_attr( self::PAGE ) . '">';
		wp_nonce_field( self::PAGE );
		submit_button( 'Update the website now' );
		echo '</form></div>';
	}
}

Storefront_Updates::boot();
