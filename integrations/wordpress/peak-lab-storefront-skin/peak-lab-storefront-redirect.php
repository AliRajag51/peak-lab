<?php
/**
 * Peak Lab headless storefront: every old WordPress address opens its own page on the storefront (www).
 *
 * Ported from StrikePoint's strikepoint-storefront-redirect.php (owner, 22 Dec 2026). NVM Headless Core's router
 * (switched on by its setting "Next.js owns customer traffic", option nvm_bridge_traffic_owner = nextjs, plus the
 * storefront address in nvm_bridge_frontend_url) sends WordPress pages to the storefront; this file answers first
 * with Peak Lab's own addresses. While that setting is off this file does nothing.
 *
 *  - pages, products, categories, blog posts, search and account screens go to their storefront address; a page
 *    the storefront does not have goes to the home page
 *  - these stay on WordPress: checkout, order received and order pay (the router's rules), the affiliate sign-up,
 *    panel (login and dashboard) and terms, the Peak Lab Credit claim, the ebook, shipment tracking links, thank-you
 *    pages, previews, logins, admin and anything that is not a person opening a page
 *  - the storefront's own server is let through: it builds its COA list from the certificate-of-analysis page
 *  - the address's own parameters come along (affiliate refs, Google Ads and Omnisend click ids, utm tags)
 *  - staff who are logged in to WordPress are sent along too (Devin, 22 Dec 2026: the old home page looked like the
 *    site had been switched back). To look at an old page, staff add ?wordpress=1 to its address
 *  - 302, not 301: switching the setting off brings visitors back at once
 */

defined( 'ABSPATH' ) || exit;

/** WordPress page => storefront path. '' keeps the page on WordPress; a page not listed goes to the home page. */
function pl_redirect_pages() {
	return array(
		// stay on WordPress
		'affiliate-signup'                => '',
		'affiliate-panel'                 => '',
		'affiliate-terms-and-conditions'  => '',
		'claim-peak-lab-credit'           => '',
		'ebook'                           => '',
		'ts-shipment-tracking'            => '',
		'thank-you-page'                  => '',
		'sms-thank-you'                   => '',
		'member-logout'                   => '',
		// storefront pages
		'home'                            => '/',
		'affiliates'                      => '/affiliates',
		'certificate-of-analysis'         => '/coa',
		'contact-us'                      => '/contact',
		'disclaimer'                      => '/disclaimer',
		'guarantee'                       => '/guarantee',
		'how-to-use-your-membership'      => '/membership',
		'lifetime-membership'             => '/membership',
		'members'                         => '/membership',
		'subscription-plan'               => '/membership',
		'member-area'                     => '/account',
		'member-login'                    => '/account',
		'member-tos-page'                 => '/terms',
		'lost-password'                   => '/account/lost-password',
		'register'                        => '/account',
		'order'                           => '/track-order',
		'track-order'                     => '/track-order',
		'peak-lab-rewards'                => '/rewards',
		'peak-lab-standard'               => '/peak-lab-standard',
		'quality'                         => '/quality',
		'privacy-policy-2'                => '/privacy',
		'refund_returns'                  => '/refunds',
		'reviews'                         => '/reviews',
		'shipping-delivery-policy'        => '/shipping',
		'shop'                            => '/shop',
		'terms-of-use'                    => '/terms',
		'verify'                          => '/verify',
		'welcome'                         => '/welcome',
		'wholesale'                       => '/wholesale',
		'wishlist'                        => '/shop',
		'https-peaklabpeptides-com-product-category-nasal-spray-kits' => '/shop?category=sprays',
	);
}

function pl_redirect_account() {
	if ( is_wc_endpoint_url( 'lost-password' ) ) {
		return isset( $_GET['key'] ) ? '/account/reset-password' : '/account/lost-password'; // phpcs:ignore WordPress.Security.NonceVerification
	}
	foreach ( array( 'orders' => 'orders', 'view-order' => 'orders', 'edit-address' => 'addresses', 'edit-account' => 'details' ) as $endpoint => $screen ) {
		if ( is_wc_endpoint_url( $endpoint ) ) {
			return '/account/' . $screen;
		}
	}
	return '/account';
}

/** The storefront path (with its own query) for the page being opened, or '' when it stays on WordPress. */
function pl_redirect_path() {
	if ( is_cart() ) {
		return '/cart';
	}
	if ( is_account_page() ) {
		return pl_redirect_account();
	}
	if ( is_product() ) {
		return '/product/' . get_post_field( 'post_name', get_queried_object_id() );
	}
	if ( is_search() ) {
		return '/shop?q=' . rawurlencode( get_search_query( false ) );
	}
	if ( is_product_category() ) {
		$to   = array( 'glps' => 'glps', 'blends' => 'blends', 'peptides' => 'peptides', 'sprays' => 'sprays', 'supplies' => 'supplies', 'memberships' => 'membership' );
		$slug = get_queried_object()->slug ?? '';
		if ( 'memberships' === $slug ) {
			return '/membership';
		}
		return isset( $to[ $slug ] ) ? '/shop?category=' . $to[ $slug ] : '/shop';
	}
	if ( is_shop() || is_product_taxonomy() ) {
		return '/shop';
	}
	if ( is_singular( 'post' ) ) {
		return '/blog/' . get_post_field( 'post_name', get_queried_object_id() );
	}
	if ( is_home() && ! is_front_page() ) {
		return '/blog';
	}
	if ( is_category() || is_tag() || is_author() || is_date() ) {
		return '/blog';
	}
	if ( is_front_page() ) {
		return '/';
	}
	if ( is_page() ) {
		$slug = trim( (string) get_page_uri( get_queried_object_id() ), '/' );
		$map  = pl_redirect_pages();
		return array_key_exists( $slug, $map ) ? $map[ $slug ] : '/';
	}
	if ( is_404() ) {
		// /r/<code> referral links and old product addresses: the storefront knows where they go
		$path = '/' . trim( (string) wp_parse_url( (string) ( $_SERVER['REQUEST_URI'] ?? '' ), PHP_URL_PATH ), '/' ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
		if ( preg_match( '#^/r/[\w.-]{1,60}$#', $path ) ) {
			return $path;
		}
		if ( preg_match( '#^/products?/([\w-]+)$#', $path, $m ) ) {
			return '/product/' . $m[1];
		}
		return '/';
	}
	return '';
}

/** What came in the address, without WordPress's own parameters. */
function pl_redirect_query() {
	$own  = '/^(p|s|page|paged|page_id|product|product_cat|product_tag|post_type|name|pagename|add-to-cart|quantity|variation_id|orderby|preview.*|elementor.*|nvm.*|attribute_.*|filter_.*|min_price|max_price|_wpnonce|_wp_http_referer|action|category|q)$/';
	$keep = array();
	$sent = filter_input_array( INPUT_GET );
	foreach ( is_array( $sent ) ? $sent : wp_unslash( $_GET ) as $key => $value ) { // phpcs:ignore WordPress.Security.NonceVerification
		$key = (string) $key;
		if ( ! is_string( $value ) || '' === $value || strlen( $value ) > 600 || ! preg_match( '/^[\w.-]{1,40}$/', $key ) || preg_match( $own, $key ) ) {
			continue;
		}
		$keep[ $key ] = $value;
	}
	return http_build_query( $keep, '', '&', PHP_QUERY_RFC3986 );
}

add_action(
	'template_redirect',
	function () {
		if ( ! class_exists( 'NVM_Headless_Bridge' ) || ! function_exists( 'is_checkout' ) ) {
			return;
		}
		if ( ! NVM_Headless_Bridge::nextjs_owns_traffic() || ! NVM_Headless_Bridge::production_origin_ready() ) {
			return;
		}
		if ( is_checkout() ) {
			return; // the router's own rules (checkout, order received, order pay)
		}
		if ( class_exists( 'NVM_Storefront_Router' ) ) {
			remove_action( 'template_redirect', array( 'NVM_Storefront_Router', 'route_customer_request' ), 4 );
		}

		// the storefront's server reading a public page (src/lib/wp/store-api.js USER_AGENT); never cached, so a
		// visitor is not handed this copy instead of the redirect
		if ( 0 === strpos( (string) ( $_SERVER['HTTP_USER_AGENT'] ?? '' ), 'PeakLabStorefront/' ) ) { // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
			defined( 'DONOTCACHEPAGE' ) || define( 'DONOTCACHEPAGE', true );
			nocache_headers();
			return;
		}

		// only a person opening a page: no form posts, previews, feeds, keyed server calls or gateway callbacks
		if ( ! in_array( $_SERVER['REQUEST_METHOD'] ?? '', array( 'GET', 'HEAD' ), true ) || is_admin() || wp_doing_ajax() || is_feed() || is_robots()
			|| is_preview() || is_customize_preview() || isset( $_GET['elementor-preview'] ) || isset( $_GET['wc-api'] ) || '' !== (string) get_query_var( 'wc-api' ) // phpcs:ignore WordPress.Security.NonceVerification
			|| isset( $_GET['wc-ajax'] ) || isset( $_GET['customer-logout'] ) || is_wc_endpoint_url( 'customer-logout' ) || isset( $_SERVER['HTTP_X_NVM_BRIDGE_KEY'] ) // phpcs:ignore WordPress.Security.NonceVerification
			|| ( isset( $_GET['wordpress'] ) && current_user_can( 'edit_posts' ) ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}

		$path = pl_redirect_path();
		if ( '' === $path ) {
			return;
		}
		$front = untrailingslashit( (string) get_option( 'nvm_bridge_frontend_url', '' ) );
		if ( '' === $front ) {
			return;
		}
		$query = pl_redirect_query();
		if ( '' !== $query ) {
			$path .= ( false === strpos( $path, '?' ) ? '?' : '&' ) . $query;
		}
		nocache_headers();
		wp_redirect( $front . $path, 302, 'Peak Lab storefront' ); // phpcs:ignore WordPress.Security.SafeRedirect -- the storefront's saved address
		exit;
	},
	3
);
