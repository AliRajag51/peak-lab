<?php
if (!defined('ABSPATH')) { exit; }

/**
 * Peak Lab headless storefront: WordPress's checkout and thank-you pages in the storefront's look.
 *
 * Ported from StrikePoint's strikepoint-checkout-skin.php. It gives the NVM Headless Core checkout skin (the
 * nvm_checkout_skin_* hooks of NVM 2.3.13) the design of www.peaklabpeptides.com: white page, Archivo headings, Inter
 * text, 48px fields with 12px corners, white section cards, the pale blue order card, the blue pill buttons. The
 * storefront header, menu and footer are drawn by peak-lab-storefront-header.php.
 *
 * Only the look changes. WooCommerce's form, every field and check, the payment methods, shipping, coupons, the
 * Peak Lab Deals pack notes, AffiliatePress tracking and every other plugin's hooks run as before (the skin keeps
 * wp_head, wp_footer and all WooCommerce checkout hooks, and on the thank-you page it runs WooCommerce's own
 * thank-you hooks so payment instructions and sale tracking still fire).
 *
 * SWITCH (safe rollout), option peak_lab_skin_mode:
 *   'off'     (default) nothing changes at all. NVM's own skin is kept off too, even with nvm_bridge_checkout_skin = yes.
 *   'preview' only for a browser that opened any page with ?pl-skin-preview=1 (cookie pl_skin_preview=1, 7 days);
 *             ?pl-skin-preview=0 clears it. Everyone else sees the old pages. Preview responses are never cached.
 *   'on'      for everyone.
 * Set it with: wp option update peak_lab_skin_mode preview   (or on / off)
 * Needs NVM's setting "checkout skin" on: wp option update nvm_bridge_checkout_skin yes
 * Emergency off without the admin: define( 'PEAK_LAB_SKIN', false ); in wp-config.php.
 * Rollback: set the option to off, or remove this file.
 *
 * Install: wp-content/mu-plugins/ (best: it then loads before NVM and NVM's skin never boots for anyone the switch
 * leaves out). It also works as a plugin or sandbox file: if it loads after NVM it takes NVM's skin hooks back off for
 * those requests. No images to upload: the logo is the storefront's own, https://www.peaklabpeptides.com/assets/logo.png.
 */

/* ------------------------------------------------------------ the switch (shared with the header file) */

if (!function_exists('pl_skin_mode')) {
	/** 'off', 'preview' or 'on'. */
	function pl_skin_mode() {
		if (defined('PEAK_LAB_SKIN') && !PEAK_LAB_SKIN) {
			return 'off';
		}
		$mode = (string) get_option('peak_lab_skin_mode', 'off');
		return in_array($mode, array('off', 'preview', 'on'), true) ? $mode : 'off';
	}

	/** The ?pl-skin-preview= value of this request: '1', '0' (anything else) or null when absent. */
	function pl_skin_param() {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended
		if (!isset($_GET['pl-skin-preview'])) {
			return null;
		}
		return (is_string($_GET['pl-skin-preview']) && '1' === $_GET['pl-skin-preview']) ? '1' : '0'; // phpcs:ignore
	}

	/** True when the switch says this request gets the new look. */
	function pl_skin_live() {
		$mode = pl_skin_mode();
		if ('on' === $mode) {
			return true;
		}
		if ('preview' !== $mode) {
			return false;
		}
		$param = pl_skin_param();
		if (null !== $param) {
			return '1' === $param;
		}
		return isset($_COOKIE['pl_skin_preview']) && is_string($_COOKIE['pl_skin_preview']) && '1' === $_COOKIE['pl_skin_preview'];
	}

	/** The storefront, where every link of these pages goes. */
	function pl_skin_front() {
		return untrailingslashit((string) apply_filters('pl_skin_front', 'https://www.peaklabpeptides.com'));
	}

	/** The storefront's logo (public/assets/logo.png there, 120 x 64). */
	function pl_skin_logo() {
		return (string) apply_filters('pl_skin_logo', 'https://www.peaklabpeptides.com/assets/logo.png');
	}

	/* ?pl-skin-preview=1 turns the preview on for this browser, ?pl-skin-preview=0 turns it off. Only in preview mode. */
	add_action(
		'init',
		function () {
			$param = pl_skin_param();
			if ('preview' !== pl_skin_mode() || null === $param || headers_sent()) {
				return;
			}
			$on = '1' === $param;
			setcookie(
				'pl_skin_preview',
				$on ? '1' : '',
				array(
					'expires'  => $on ? time() + 7 * DAY_IN_SECONDS : time() - YEAR_IN_SECONDS,
					'path'     => '/',
					'domain'   => (defined('COOKIE_DOMAIN') && COOKIE_DOMAIN) ? COOKIE_DOMAIN : '',
					'secure'   => is_ssl(),
					'httponly' => true,
					'samesite' => 'Lax',
				)
			);
			if ($on) {
				$_COOKIE['pl_skin_preview'] = '1';
			} else {
				unset($_COOKIE['pl_skin_preview']);
			}
		},
		1
	);

	/* A preview page is never cached, so nobody else is served the new look and the previewer is not served the old one. */
	add_action(
		'template_redirect',
		function () {
			if ('preview' !== pl_skin_mode()) {
				return;
			}
			if (null !== pl_skin_param() || pl_skin_live()) {
				nocache_headers();
				do_action('litespeed_control_set_nocache', 'peak lab skin preview');
			}
		},
		1
	);
}

/* ------------------------------------------------------------ NVM's skin follows the switch */

/*
 * nvm_bridge_checkout_skin = yes switches NVM's skin on for everyone. These two filters keep it to the requests the
 * switch allows: off for everybody in 'off', only for the preview browser in 'preview'.
 */
add_filter(
	'nvm_checkout_skin_enabled',
	function ($enabled) {
		return $enabled && pl_skin_live();
	},
	99
);
add_filter(
	'nvm_checkout_skin_applies',
	function ($applies) {
		return $applies && pl_skin_live();
	},
	99
);

if (!function_exists('pl_skin_strip_nvm')) {
	/**
	 * NVM boots its skin while plugins load. If this file loaded after NVM, NVM already hooked its column wrappers,
	 * thumbnails and the variation-list filter into every checkout: take them back off when the switch says no.
	 */
	function pl_skin_strip_nvm() {
		if (pl_skin_live() || !class_exists('NVM_Checkout_Skin')) {
			return;
		}
		$skin = 'NVM_Checkout_Skin';
		remove_filter('template_include', array($skin, 'take_over'), 99);
		remove_action('wp_enqueue_scripts', array($skin, 'enqueue'), 20);
		remove_action('woocommerce_checkout_before_customer_details', array($skin, 'open_col_form'), 10);
		remove_action('woocommerce_checkout_after_customer_details', array($skin, 'close_col'), 10);
		remove_action('woocommerce_checkout_before_order_review_heading', array($skin, 'open_col_side'), 10);
		remove_action('woocommerce_checkout_after_order_review', array($skin, 'close_col'), 10);
		remove_filter('woocommerce_get_item_data', array($skin, 'drop_variation_meta'), 10);
		remove_filter('woocommerce_cart_item_name', array($skin, 'item_thumbnail'), 10);
	}
}
if (did_action('plugins_loaded')) {
	pl_skin_strip_nvm();
} else {
	add_action('plugins_loaded', 'pl_skin_strip_nvm', 1);
}

/* ------------------------------------------------------------ helpers */

if (!function_exists('pl_skin_applies')) {
	/** True on the pages NVM's skin draws for this request (checkout, order-pay, order-received). */
	function pl_skin_applies() {
		return pl_skin_live()
			&& class_exists('NVM_Checkout_Skin')
			&& NVM_Checkout_Skin::skin_enabled()
			&& NVM_Checkout_Skin::applies();
	}
}

if (!function_exists('pl_skin_checkout_context')) {
	/** The checkout, also inside WooCommerce's own refreshes of it (wc-ajax update_order_review), never the receipt. */
	function pl_skin_checkout_context() {
		if (!pl_skin_live() || !class_exists('NVM_Checkout_Skin') || !NVM_Checkout_Skin::skin_enabled() || !function_exists('is_checkout')) {
			return false;
		}
		return is_checkout() && !is_order_received_page();
	}
}

/*
 * WoodMart's own checkout and thank-you layouts (its layout builder) print the whole theme page from template_include
 * instead of handing a template back, so with the skin on a page could hold both checkouts. On the skinned pages
 * only, WoodMart's layouts step aside (Peak Lab has the builder off today; this keeps it safe if it is turned on).
 */
add_action(
	'template_redirect',
	function () {
		if (!pl_skin_applies()) {
			return;
		}
		global $wp_filter;
		if (empty($wp_filter['template_include'])) {
			return;
		}
		$woodmart = array('XTS\Modules\Layouts\Checkout', 'XTS\Modules\Layouts\Thank_You_Page');
		foreach ($wp_filter['template_include']->callbacks as $priority => $callbacks) {
			foreach ($callbacks as $callback) {
				$fn = $callback['function'];
				if (is_array($fn) && is_object($fn[0]) && in_array(get_class($fn[0]), $woodmart, true)) {
					remove_filter('template_include', $fn, $priority);
				}
			}
		}
	},
	99
);

/* ------------------------------------------------------------ tokens, font, words */

/** The storefront's design (src/styles.css there). */
add_filter(
	'nvm_checkout_skin_tokens',
	function ($tokens) {
		if (!pl_skin_live()) {
			return $tokens;
		}
		return array_merge(
			(array) $tokens,
			array(
				'brand'         => '#0095ce',
				'brand-hover'   => '#008fc5',
				'brand-shadow'  => 'rgba(0,163,223,.25)',
				'on-brand'      => '#ffffff',
				'on-brand-soft' => 'rgba(255,255,255,.8)',
				'accent'        => '#1e9bff',
				'accent-deep'   => '#005cc2',
				'accent-line'   => 'rgba(30,155,255,.25)',
				'ink'           => '#0a1024',
				'muted'         => '#545c72',
				'muted-soft'    => 'rgba(84,92,114,.75)',
				'page'          => '#ffffff',
				'surface'       => '#ffffff',
				'tint'          => '#e8f1fc',
				'line'          => 'rgba(10,16,36,.1)',
				'line-strong'   => 'rgba(10,16,36,.2)',
				'focus'         => 'rgba(30,155,255,.35)',
				'danger'        => '#dc2626',
				'font'          => 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
				'font-display'  => 'Archivo, system-ui, sans-serif',
				'size'          => '15px',
				'size-lg'       => '16px',
				'size-sm'       => '14px',
				'size-xs'       => '11px',
				'h1'            => 'clamp(1.85rem, 3.2vw, 3.1rem)',
				'h3'            => '1.25rem',
				'total'         => '24px',
				'maxw'          => '1300px',
				'gut'           => 'clamp(16px, 4vw, 40px)',
				'pad'           => 'clamp(18px, 3vw, 28px)',
				'pad-side'      => 'clamp(18px, 3vw, 28px)',
				'radius'        => '18px',
				'radius-field'  => '12px',
				'radius-pill'   => '999px',
				'field-h'       => '48px',
				'btn-h'         => '48px',
				'btn-h-lg'      => '52px',
				'thumb'         => '56px',
			)
		);
	}
);

/** The fonts the storefront loads (src/app/layout.jsx). */
add_filter(
	'nvm_checkout_skin_webfont',
	function ($url) {
		if (!pl_skin_live()) {
			return $url;
		}
		return 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Inter:wght@400;500;600;700&display=swap';
	}
);

/** The words. The skin's own bar and footer are replaced by the storefront header and footer. */
add_filter(
	'nvm_checkout_skin_brand',
	function ($brand) {
		if (!pl_skin_live()) {
			return $brand;
		}
		return array_merge(
			(array) $brand,
			array(
				'show_bar'         => false,
				'show_title'       => true,
				'name'             => 'Peak Lab Peptides',
				'logo'             => pl_skin_logo(),
				'home'             => pl_skin_front(),
				'help_url'         => pl_skin_front() . '/contact',
				'help_label'       => 'Need help?',
				'checkout_eyebrow' => 'Secure checkout',
				'checkout_title'   => 'Checkout',
				'checkout_sub'     => '',
				'receipt_eyebrow'  => 'Order confirmed',
				'receipt_title'    => 'Thank you. Your order is in.',
				'receipt_sub'      => 'Look for an email and a text from us with a secure payment link to finalize your order. You can keep this page for your records.',
				'footnote'         => 'Products intended for laboratory research use only.',
			)
		);
	}
);

/* ------------------------------------------------------------ thank-you page */

/*
 * The skin's receipt prints the order table itself and leaves out WooCommerce's thank-you hooks. Those show the
 * payment instructions, and plugins count the sale on them (GTM4WP, Google, Omnisend, AffiliatePress, Stape), so they
 * are run here, once, in WooCommerce's own order: before the order table, then after it. This runs only for a visitor
 * with the order's key: the skin prints the table for nobody else.
 */
add_action(
	'woocommerce_order_details_before_order_table',
	function ($order) {
		if (!($order instanceof WC_Order) || !pl_skin_applies() || !is_order_received_page() || did_action('woocommerce_before_thankyou')) {
			return;
		}
		do_action('woocommerce_before_thankyou', $order->get_id());
		echo '<div class="pl-next">';
		do_action('woocommerce_thankyou_' . $order->get_payment_method(), $order->get_id());
		echo '</div>';
	},
	5
);
add_action(
	'woocommerce_order_details_after_order_table',
	function ($order) {
		if (!($order instanceof WC_Order) || !pl_skin_applies() || !is_order_received_page() || did_action('woocommerce_thankyou')) {
			return;
		}
		// the table is on the page already
		remove_action('woocommerce_thankyou', 'woocommerce_order_details_table', 10);
		do_action('woocommerce_thankyou', $order->get_id());
	},
	50
);

/* ------------------------------------------------------------ order card */

/** "Edit cart" beside "Your order": back to the storefront's cart page. */
add_action(
	'woocommerce_checkout_before_order_review_heading',
	function () {
		if (pl_skin_applies()) {
			printf('<a class="pl-edit-cart" target="_self" href="%s">Edit cart</a>', esc_url(pl_skin_front() . '/cart'));
		}
	},
	20
);

/* ------------------------------------------------------------ style */

add_action(
	'wp_enqueue_scripts',
	function () {
		if (!pl_skin_applies() || !wp_style_is('nvm-checkout-skin', 'enqueued')) {
			return;
		}
		$css = <<<'CSS'
/* ---- page ---- */
body.nvm-skin{background:#fff!important;color:#0a1024;font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:clip}
.nvm-skin .nvm-body{padding:28px 0 64px}
@media (min-width:768px){.nvm-skin .nvm-body{padding:40px 0 96px}}
.nvm-skin .nvm-wrap{width:100%;max-width:calc(1300px + 2 * clamp(16px,4vw,40px));padding-left:clamp(16px,4vw,40px);padding-right:clamp(16px,4vw,40px);box-sizing:border-box}
.nvm-skin .nvm-foot{display:none}
.nvm-skin *{box-sizing:border-box}
.nvm-skin .nvm-checkout,.nvm-skin form.checkout,.nvm-skin .nvm-col-form,.nvm-skin .nvm-col-side{min-width:0;max-width:100%}

/* the page heading: the storefront's eyebrow and section title */
.nvm-skin .nvm-head{padding-top:0;margin:0 0 28px}
.nvm-skin .nvm-head__eyebrow{margin:0 0 10px;color:#005cc2;font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase}
.nvm-skin .nvm-head__eyebrow::before{display:none}
.nvm-skin .nvm-head__title,.nvm-skin .nvm-receipt__title{margin:0;font-family:Archivo,sans-serif!important;font-variation-settings:"wdth" 108;font-size:clamp(1.85rem,3.2vw,3.1rem)!important;font-weight:700;line-height:1.06!important;letter-spacing:-.035em!important;text-transform:none!important;color:#0a1024}

/* two columns from 1024px: the form, then the order card */
@media (min-width:1024px){.nvm-skin form.checkout.woocommerce-checkout{grid-template-columns:minmax(0,1fr) minmax(0,440px)!important;gap:48px!important;align-items:start}}

/* ---- the form: white cards (the storefront's account cards) ---- */
.nvm-skin #customer_details .col-1,.nvm-skin #customer_details .col-2{float:none!important;width:auto!important;max-width:none!important;background:#fff;border:1px solid rgba(10,16,36,.1)!important;border-radius:18px!important;box-shadow:none;padding:clamp(18px,3vw,28px)!important}
.nvm-skin #customer_details .col-2{margin-top:16px}
.nvm-skin form.checkout h3,.nvm-skin #order_review_heading{margin:0 0 16px!important;font-family:Archivo,sans-serif!important;font-variation-settings:"wdth" 108;font-size:1.25rem!important;font-weight:700!important;line-height:1.2!important;letter-spacing:-.03em!important;text-transform:none!important;color:#0a1024!important}
.nvm-skin #ship-to-different-address{margin:0!important}
.nvm-skin #ship-to-different-address label{display:flex!important;align-items:center;gap:10px;margin:0;font-family:Archivo,sans-serif!important;font-size:1.1rem!important;font-weight:700!important;text-transform:none!important;letter-spacing:-.02em!important;color:#0a1024!important;cursor:pointer}
.nvm-skin #ship-to-different-address input[type=checkbox]{width:20px;height:20px;margin:0;accent-color:#005cc2}
.nvm-skin .woocommerce-billing-fields__field-wrapper,.nvm-skin .woocommerce-shipping-fields__field-wrapper,.nvm-skin .woocommerce-additional-fields__field-wrapper,.nvm-skin .woocommerce-account-fields .create-account{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:16px!important}
.nvm-skin .woocommerce-shipping-fields .shipping_address{margin-top:16px}
.nvm-skin .woocommerce-additional-fields{margin-top:20px}
@media (min-width:640px){
.nvm-skin form.checkout .woocommerce-billing-fields__field-wrapper,.nvm-skin form.checkout .woocommerce-shipping-fields__field-wrapper{grid-template-columns:repeat(2,minmax(0,1fr))!important}
.nvm-skin form.checkout .woocommerce-billing-fields__field-wrapper > .form-row,.nvm-skin form.checkout .woocommerce-shipping-fields__field-wrapper > .form-row{grid-column:1/-1}
.nvm-skin form.checkout .woocommerce-billing-fields__field-wrapper > .form-row-first,.nvm-skin form.checkout .woocommerce-shipping-fields__field-wrapper > .form-row-first{grid-column:1}
.nvm-skin form.checkout .woocommerce-billing-fields__field-wrapper > .form-row-last,.nvm-skin form.checkout .woocommerce-shipping-fields__field-wrapper > .form-row-last{grid-column:2}
}
.nvm-skin form.checkout .form-row{float:none!important;width:auto!important;min-width:0;margin:0!important;padding:0!important;display:flex;flex-direction:column}
.nvm-skin form.checkout .form-row label:not(.checkbox):not(.woocommerce-form__label-for-checkbox){display:block;margin:0 0 6px!important;padding:0;font-family:Inter,system-ui,sans-serif!important;font-size:13.5px!important;font-weight:600!important;line-height:1.4!important;text-transform:none!important;letter-spacing:0!important;color:#0a1024!important}
.nvm-skin form.checkout .form-row label .optional{font-weight:400;color:#545c72;font-size:inherit}
.nvm-skin form.checkout .form-row label .required{color:#dc2626;text-decoration:none;border:0}
.nvm-skin form.checkout .form-row .woocommerce-input-wrapper{display:block;width:100%}
.nvm-skin form.checkout .form-row input.input-text,.nvm-skin form.checkout .form-row select:not(.select2-hidden-accessible),.nvm-skin form.checkout .form-row .select2-container .select2-selection--single{width:100%!important;max-width:100%;height:48px!important;min-height:48px;margin:0;border:1px solid rgba(10,16,36,.2)!important;border-radius:12px!important;background:#fff!important;padding:0 14px!important;font-family:Inter,system-ui,sans-serif;font-size:16px!important;line-height:46px;color:#0a1024!important;box-shadow:none!important;outline:0}
.nvm-skin form.checkout .form-row .select2-container{width:100%!important}
.nvm-skin form.checkout .form-row .select2-container .select2-selection--single .select2-selection__rendered{line-height:46px!important;padding:0!important;color:#0a1024}
.nvm-skin form.checkout .form-row .select2-container .select2-selection--single .select2-selection__arrow{height:46px!important;right:10px!important}
.nvm-skin form.checkout .form-row textarea{width:100%!important;min-height:120px;border:1px solid rgba(10,16,36,.2)!important;border-radius:12px!important;background:#fff!important;padding:12px 14px!important;font-size:16px!important;line-height:1.5;color:#0a1024;box-shadow:none!important}
.nvm-skin form.checkout .form-row input.input-text:focus,.nvm-skin form.checkout .form-row textarea:focus,.nvm-skin form.checkout .form-row select:not(.select2-hidden-accessible):focus,.nvm-skin form.checkout .form-row .select2-container--focus .select2-selection--single,.nvm-skin form.checkout .form-row .select2-container--open .select2-selection--single{border-color:#005cc2!important;outline:2px solid rgba(30,155,255,.35)!important;outline-offset:0}
.nvm-skin form.checkout .form-row input.input-text::placeholder,.nvm-skin form.checkout .form-row textarea::placeholder{color:#545c72;opacity:1}
.nvm-skin form.checkout .form-row.woocommerce-invalid input.input-text,.nvm-skin form.checkout .form-row.woocommerce-invalid .select2-selection--single{border-color:#dc2626!important}
.nvm-skin form.checkout .form-row .checkout-inline-error-message{order:9;margin:6px 0 0;color:#dc2626;font-size:13px;line-height:1.35}
.nvm-skin form.checkout label.checkbox,.nvm-skin form.checkout .form-row .woocommerce-form__label-for-checkbox{display:block!important;position:relative;padding-left:30px!important;margin:0!important;font-size:14.5px!important;font-weight:400!important;line-height:1.5!important;text-transform:none!important;letter-spacing:0!important;color:#545c72!important}
.nvm-skin form.checkout input[type=checkbox]{flex:none;width:18px;height:18px;margin:2px 0 0;accent-color:#005cc2}
.nvm-skin .select2-dropdown{border:1px solid rgba(10,16,36,.15);border-radius:12px;overflow:hidden;box-shadow:0 18px 40px -24px rgba(10,16,36,.5)}
.nvm-skin .select2-container--default .select2-results__option--highlighted[aria-selected],.nvm-skin .select2-container--default .select2-results__option--highlighted[data-selected]{background:#e8f1fc;color:#0a1024}
.nvm-skin .select2-search--dropdown .select2-search__field{height:40px;border:1px solid rgba(10,16,36,.2);border-radius:10px;padding:0 10px;font-size:16px}

/* ---- order card: the storefront's order summary (page-card) ---- */
.nvm-skin .nvm-col-side{position:relative;background:#f5f7fb!important;border:0!important;border-radius:22px!important;box-shadow:none!important;padding:clamp(18px,3vw,28px)!important}
@media (min-width:1024px){.nvm-skin .nvm-col-side{position:sticky;top:100px}.admin-bar.nvm-skin .nvm-col-side{top:132px}}
.nvm-skin #order_review{float:none!important;width:auto!important;background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;margin:14px 0 0!important}
.nvm-skin .pl-edit-cart{position:absolute;right:clamp(18px,3vw,28px);top:clamp(20px,3vw,30px);font-size:14px;font-weight:600;color:#005cc2!important;text-decoration:underline!important;text-underline-offset:4px}
.nvm-skin #order_review .wd-table-wrapper{margin:0;overflow:visible}
.nvm-skin #order_review table.shop_table{width:100%;table-layout:fixed;border:0!important;border-collapse:collapse;margin:0;background:transparent!important}
.nvm-skin #order_review table.shop_table thead{display:none}
.nvm-skin #order_review table.shop_table th,.nvm-skin #order_review table.shop_table td{border:0!important;padding:0;background:transparent!important;font-family:Inter,system-ui,sans-serif;font-size:14.5px;color:#545c72;text-transform:none!important;letter-spacing:0!important;font-weight:400}
.nvm-skin #order_review tr.cart_item td{padding:12px 0;vertical-align:middle}
.nvm-skin #order_review tr.cart_item + tr.cart_item td{border-top:1px solid rgba(10,16,36,.08)!important}
.nvm-skin #order_review tr.cart_item td.product-name,.nvm-skin #order_review tr.cart_item td.product-name *{white-space:normal;overflow-wrap:anywhere}
.nvm-skin #order_review tr.cart_item td.product-name{color:#0a1024;font-size:14.5px;font-weight:600;line-height:1.35}
.nvm-skin #order_review tr.cart_item td.product-name a{color:#0a1024!important;text-decoration:none}
.nvm-skin #order_review tr.cart_item td.product-total,.nvm-skin #order_review tr.cart_item td:last-child{width:96px;text-align:right;color:#0a1024;font-weight:600;font-size:14.5px;white-space:nowrap;padding-left:12px;font-variant-numeric:tabular-nums}
.nvm-skin #order_review .product-quantity{color:#545c72;font-weight:500}
.nvm-skin #order_review .nvm-line{display:flex;align-items:center;gap:12px}
.nvm-skin #order_review .nvm-line__thumb,.nvm-skin #order_review .nvm-line__thumb img{flex:none;width:56px;height:56px;border-radius:12px;object-fit:cover;background:#e8f1fc}
.nvm-skin #order_review .nvm-line__name{min-width:0;overflow-wrap:anywhere;color:#0a1024;font-size:14.5px;font-weight:600;line-height:1.35}
/* WoodMart's order line (picture, name, remove cross, quantity buttons), if its checkout options are on */
.nvm-skin .wd-checkout-prod-img{display:none}
.nvm-skin #order_review td.wd-checkout-prod{position:relative;display:block;white-space:normal;padding:12px 30px 12px 0}
.nvm-skin #order_review .wd-checkout-remove-btn-wrapp{position:absolute;top:12px;right:0;margin:0}
.nvm-skin #order_review a.wd-checkout-remove-btn{display:grid;place-items:center;width:26px;height:26px;border-radius:999px;font-size:15px;line-height:1;color:#545c72!important}
.nvm-skin #order_review a.wd-checkout-remove-btn:hover{background:#fef2f2;color:#dc2626!important}
.nvm-skin #order_review .wd-checkout-prod-cont{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;column-gap:12px}
.nvm-skin #order_review .wd-checkout-prod-title{display:block;min-width:0}
.nvm-skin #order_review .cart-product-label-link,.nvm-skin #order_review .cart-product-label{display:block;white-space:normal;text-decoration:none}
.nvm-skin #order_review .wd-checkout-prod-title .quantity{display:inline-flex;align-items:center;gap:8px;margin:10px 0 0 68px}
.nvm-skin #order_review .quantity input.btn,.nvm-skin #order_review .quantity input.minus,.nvm-skin #order_review .quantity input.plus{width:30px;min-width:30px;height:30px;border-radius:999px;border:1px solid rgba(10,16,36,.15);background:#fff;color:#0a1024;font-size:15px;line-height:1;padding:0;cursor:pointer}
.nvm-skin #order_review .quantity input.btn:hover{border-color:rgba(30,155,255,.5);color:#005cc2}
.nvm-skin #order_review .quantity input.qty{width:30px;min-width:30px;height:30px;padding:0;border:0;box-shadow:none;background:transparent;text-align:center;font-size:14.5px;font-weight:600;color:#0a1024}
.nvm-skin #order_review .wd-checkout-prod-total,.nvm-skin #order_review .wd-checkout-prod-total .amount{color:#0a1024;font-size:14.5px;font-weight:600;white-space:nowrap}
/* the pack bought (Peak Lab Deals), under the name in the storefront blue */
.nvm-skin #order_review ul.variation,.nvm-skin #order_review dl.variation{list-style:none;margin:6px 0 0 68px;padding:0;border:0}
.nvm-skin #order_review .nvm-line + ul.variation,.nvm-skin #order_review .nvm-line + dl.variation{margin-left:68px}
.nvm-skin #order_review ul.variation li,.nvm-skin #order_review dl.variation dd,.nvm-skin #order_review dl.variation dt{display:block;margin:0;padding:0;float:none}
.nvm-skin #order_review .variation-Pack .item-variation-name,.nvm-skin #order_review dl.variation dt.variation-Pack{display:none}
.nvm-skin #order_review ul.variation .item-variation-value,.nvm-skin #order_review ul.variation p,.nvm-skin #order_review dl.variation dd,.nvm-skin #order_review dl.variation p{margin:0;padding:0;color:#005cc2;font-size:13px;font-weight:600;line-height:1.35}
/* totals */
.nvm-skin #order_review tfoot tr,.nvm-skin #order_review tbody tr{border:0!important;box-shadow:none!important}
.nvm-skin #order_review tfoot tr th,.nvm-skin #order_review tfoot tr td{padding:5px 0!important;font-size:14.5px;color:#545c72;font-variant-numeric:tabular-nums}
.nvm-skin #order_review tfoot th{text-align:left}
.nvm-skin #order_review tfoot td{text-align:right}
.nvm-skin #order_review tfoot tr.cart-subtotal th,.nvm-skin #order_review tfoot tr.cart-subtotal td{border-top:1px solid rgba(10,16,36,.1)!important;padding-top:16px!important}
.nvm-skin #order_review tfoot .amount{color:inherit;font-weight:inherit}
.nvm-skin #order_review tr.cart-discount th,.nvm-skin #order_review tr.cart-discount td,.nvm-skin #order_review tr.cart-discount .amount{font-weight:600;color:#005cc2}
.nvm-skin #order_review tr.cart-discount a{color:#545c72!important;font-weight:400;font-size:13px}
.nvm-skin #order_review tr.fee th,.nvm-skin #order_review tr.fee td{color:#545c72}
.nvm-skin #order_review tr.woocommerce-shipping-totals > th{display:none}
.nvm-skin #order_review tr.woocommerce-shipping-totals > td{display:block;padding:12px 0 6px!important;text-align:left}
.nvm-skin #order_review tr.woocommerce-shipping-totals > td::before{content:"Shipping";display:block;margin-bottom:8px;font-size:14.5px;font-weight:600;color:#0a1024}
.nvm-skin #shipping_method{list-style:none;margin:0!important;padding:0!important;display:grid;gap:8px}
.nvm-skin #shipping_method li{position:relative;display:block;width:100%;margin:0!important;padding:0!important;text-align:left}
.nvm-skin #shipping_method li input{position:absolute;left:16px;top:50%;transform:translateY(-50%);margin:0;width:18px;height:18px;accent-color:#005cc2}
.nvm-skin #shipping_method li label{width:100%;display:flex!important;align-items:center;justify-content:space-between;gap:12px;min-height:52px;margin:0!important;padding:12px 16px 12px 44px!important;border:1px solid rgba(10,16,36,.2);border-radius:12px;background:#fff;font-size:14.5px!important;font-weight:600!important;color:#0a1024!important;text-transform:none!important;letter-spacing:0!important;cursor:pointer}
.nvm-skin #shipping_method li:has(input:checked) label,.nvm-skin #shipping_method li:only-child label{border-color:#005cc2;background:#e8f1fc}
.nvm-skin #shipping_method li label .amount{color:#005cc2;font-weight:600}
.nvm-skin #order_review tr.order-total th,.nvm-skin #order_review tr.order-total td{border-top:1px solid rgba(10,16,36,.1)!important;padding-top:14px!important;color:#0a1024;font-weight:600;font-size:15px;vertical-align:baseline}
.nvm-skin #order_review tr.order-total td strong,.nvm-skin #order_review tr.order-total td .amount{font-family:Archivo,sans-serif;font-size:24px;font-weight:700;letter-spacing:-.02em;color:#0a1024}
.nvm-skin #order_review tr.order-total td small,.nvm-skin #order_review tr.order-total td .includes_tax{display:block;font-size:12.5px;font-weight:400;color:#545c72}

/* ---- notices ---- */
.nvm-skin form.checkout > .woocommerce-NoticeGroup{grid-column:1/-1;margin:0}
.nvm-skin .woocommerce-error,.nvm-skin .woocommerce-NoticeGroup .woocommerce-error{display:block;list-style:none;margin:0 0 16px;padding:14px 18px;border:1px solid rgba(220,38,38,.25)!important;border-radius:14px;background:#fef2f2!important;color:#b91c1c!important;font-size:14.5px;line-height:1.5;text-align:left}
.nvm-skin .woocommerce-error::before{display:none}
.nvm-skin .woocommerce-error li{display:block;margin:0;padding:2px 0;text-align:left}
.nvm-skin .woocommerce-error a{color:#b91c1c!important;font-weight:600;text-decoration:underline}
.nvm-skin .woocommerce-message,.nvm-skin .woocommerce-info{margin:0 0 16px;padding:14px 18px;border:0!important;border-radius:14px;background:#e8f1fc!important;color:#0a1024!important;font-size:14.5px;line-height:1.5}
.nvm-skin .woocommerce-message::before,.nvm-skin .woocommerce-info::before{display:none}
.nvm-skin .woocommerce-message a,.nvm-skin .woocommerce-info a{color:#005cc2!important;font-weight:600;text-decoration:underline;text-underline-offset:4px}

/* ---- coupon ---- */
.nvm-skin .woocommerce-form-coupon-toggle{margin:0 0 16px}
.nvm-skin .woocommerce-form-coupon-toggle .woocommerce-info{display:block!important;margin:0;padding:12px 16px;border:0!important;border-radius:12px;background:#f5f7fb!important;box-shadow:none!important;font-size:14.5px;color:#545c72!important}
.nvm-skin .woocommerce-form-coupon-toggle .woocommerce-info::before{display:none}
.nvm-skin .woocommerce-form-coupon-toggle .woocommerce-info a{color:#005cc2!important;font-weight:600;text-decoration:underline;text-underline-offset:4px}
.nvm-skin form.checkout_coupon{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px!important;padding:16px!important;border:1px solid rgba(10,16,36,.1)!important;border-radius:18px!important;background:#fff}
.nvm-skin form.checkout_coupon > p:not(.form-row){flex-basis:100%;margin:0;font-size:14px;color:#545c72}
.nvm-skin form.checkout_coupon .form-row{flex:1 1 180px;float:none!important;width:auto!important;margin:0!important;padding:0!important}
.nvm-skin form.checkout_coupon .form-row-last{flex:0 0 auto}
.nvm-skin form.checkout_coupon input.input-text{width:100%;height:48px;border:1px solid rgba(10,16,36,.2)!important;border-radius:12px!important;padding:0 14px!important;font-size:16px;box-shadow:none!important}
.nvm-skin form.checkout_coupon input.input-text:focus{border-color:#005cc2!important;outline:2px solid rgba(30,155,255,.35);outline-offset:0}
.nvm-skin form.checkout_coupon button{height:48px;min-height:48px;border:1px solid rgba(0,163,223,.4)!important;border-radius:999px!important;padding:0 22px!important;background:#fff!important;color:#0095ce!important;font-family:Inter,system-ui,sans-serif;font-size:14px!important;font-weight:600!important;text-transform:none!important;letter-spacing:0!important;box-shadow:none!important}
.nvm-skin form.checkout_coupon button:hover{border-color:#00a3df!important;background:linear-gradient(135deg,#00b5ed,#0095ce)!important;color:#fff!important}
.nvm-skin .woocommerce-form-login-toggle .woocommerce-info{border-radius:12px}

/* ---- payment, terms, place order ---- */
.nvm-skin #payment{background:transparent!important;border:0!important;border-radius:0;margin:18px 0 0;padding:0!important}
.nvm-skin #payment ul.payment_methods{display:grid;gap:8px;border:0!important;padding:0!important;margin:0!important;list-style:none}
.nvm-skin #payment ul.payment_methods li{list-style:none;margin:0!important;padding:14px 16px!important;border:1px solid rgba(10,16,36,.2);border-radius:12px;background:#fff;line-height:1.5}
.nvm-skin #payment ul.payment_methods li:has(> input:checked),.nvm-skin #payment ul.payment_methods li:only-child{border-color:#005cc2;background:#e8f1fc}
.nvm-skin #payment ul.payment_methods li > input[type=radio]{width:18px;height:18px;margin:0 8px 0 0;vertical-align:middle;accent-color:#005cc2}
.nvm-skin #payment ul.payment_methods li > label{display:inline!important;margin:0!important;font-family:Inter,system-ui,sans-serif;font-size:15px!important;font-weight:600!important;color:#0a1024!important;text-transform:none!important;letter-spacing:0!important;vertical-align:middle;cursor:pointer}
.nvm-skin #payment ul.payment_methods li > label img{display:inline-block;max-height:24px;width:auto;margin:0 0 0 6px;vertical-align:middle}
.nvm-skin #payment div.payment_box{margin:10px 0 0!important;padding:0!important;background:transparent!important;border:0;font-size:14px;line-height:1.6;color:#545c72}
.nvm-skin #payment div.payment_box::before{display:none!important}
.nvm-skin #payment div.payment_box input.input-text,.nvm-skin #payment div.payment_box select{height:48px;border:1px solid rgba(10,16,36,.2);border-radius:12px;padding:0 14px;font-size:16px;background:#fff}
.nvm-skin #payment .place-order{padding:0!important;margin:16px 0 0!important;background:transparent!important}
.nvm-skin .woocommerce-privacy-policy-text,.nvm-skin .woocommerce-privacy-policy-text p{font-size:13px;line-height:1.55;color:#545c72}
.nvm-skin .woocommerce-privacy-policy-text a,.nvm-skin .woocommerce-terms-and-conditions-wrapper a{color:#005cc2!important;font-weight:600;text-decoration:underline;text-underline-offset:4px}
.nvm-skin #payment .place-order label,.nvm-skin #payment .place-order label *{text-transform:none!important;letter-spacing:0!important}
/* checkbox labels: one text flow (links and the * stay inline), the box sits at the start of the first line */
.nvm-skin form.checkout label.checkbox>input[type=checkbox],.nvm-skin form.checkout .woocommerce-form__label-for-checkbox>input[type=checkbox]{position:absolute!important;left:0;top:2px;margin:0!important}
.nvm-skin form.checkout label.checkbox .label,.nvm-skin form.checkout label.checkbox .optional{font-size:14px!important;color:#545c72}
.nvm-skin form.checkout label.checkbox .optional{display:inline!important;position:static!important;top:auto!important;margin-left:4px;vertical-align:baseline!important;line-height:inherit!important;font-weight:400}
.nvm-skin form.checkout #omnisend_newsletter_checkbox_field{margin-top:10px!important}
/* the address search box (Google Places) drawn like the other fields; never overflow:hidden, it hides the suggestions */
.nvm-skin .fmeaacoc-place-autocomplete{display:block;min-height:48px;border:1px solid rgba(10,16,36,.2);border-radius:12px;overflow:visible;background:#fff;color-scheme:light}
.nvm-skin #payment .place-order label.checkbox,.nvm-skin #payment .place-order .woocommerce-form__label-for-checkbox{display:block!important;position:relative;padding-left:30px!important;font-size:14px!important;line-height:1.5;color:#545c72!important;font-weight:400!important}
.nvm-skin #payment .place-order input[type=checkbox]{flex:none;width:18px;height:18px;margin:2px 0 0;accent-color:#005cc2}
.nvm-skin #place_order{display:flex;align-items:center;justify-content:center;width:100%!important;height:52px!important;min-height:52px;margin:12px 0 0!important;float:none!important;border:1px solid #00a3df!important;border-radius:999px!important;background:linear-gradient(135deg,#00b5ed,#0095ce)!important;box-shadow:none;color:#fff!important;font-family:Inter,system-ui,sans-serif!important;font-size:15px!important;font-weight:600!important;text-transform:none!important;letter-spacing:0!important;transition:box-shadow .3s,background .3s}
.nvm-skin #place_order:hover{background:#008fc5!important;box-shadow:0 5px 18px rgba(0,163,223,.25)}
.nvm-skin #place_order:focus-visible{outline:2px solid #00a3df;outline-offset:4px}
.nvm-skin .blockUI.blockOverlay{border-radius:22px}

/* ---- thank-you page ---- */
.nvm-skin .nvm-checkout>.woocommerce{max-width:none!important;width:100%!important}
.nvm-skin .nvm-receipt{max-width:760px;margin-inline:auto!important;text-align:center}
.nvm-skin .nvm-receipt__tick{margin-inline:auto!important}
.nvm-skin .nvm-receipt__sub{margin-inline:auto!important}
.nvm-skin .nvm-receipt__tick{background:#005cc2!important;color:#fff!important}
.nvm-skin .nvm-receipt__sub{margin-top:12px;color:#545c72;font-size:16px;line-height:1.65;max-width:60ch}
.nvm-skin ul.order_details{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:24px 0 0!important;padding:clamp(18px,3vw,24px)!important;list-style:none;border:0!important;border-radius:22px;background:#f5f7fb}
.nvm-skin ul.order_details li{margin:0!important;padding:0!important;border:0!important;float:none!important;background:transparent!important;text-align:left;font-size:12px!important;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#545c72}
.nvm-skin ul.order_details li strong{display:block;margin-top:4px;font-size:15px!important;font-weight:600;letter-spacing:0;text-transform:none;color:#0a1024;overflow-wrap:anywhere}
.nvm-skin .nvm-receipt-blocks{align-items:start;margin-top:24px}
.nvm-skin .woocommerce-order-details,.nvm-skin .woocommerce-customer-details,.nvm-skin .woocommerce-order-downloads{background:#fff!important;border:1px solid rgba(10,16,36,.1)!important;border-radius:18px!important;padding:clamp(18px,3vw,28px)!important}
.nvm-skin.woocommerce-order-received h2{margin:0 0 14px;font-family:Archivo,sans-serif!important;font-size:1.25rem!important;font-weight:700;letter-spacing:-.03em;text-transform:none!important;color:#0a1024}
.nvm-skin.woocommerce-order-received .woocommerce-table :is(th,td,a){font-family:inherit!important;text-transform:none!important;letter-spacing:0!important}
.nvm-skin.woocommerce-order-received .woocommerce-table a{color:#0a1024!important}
.nvm-skin .woocommerce-customer-details address{border:0!important;padding:0!important;font-style:normal;line-height:1.6;color:#545c72}
.nvm-skin .pl-next{margin:0 0 20px;padding:14px 18px;border-radius:14px;background:#e8f1fc;color:#0a1024;font-size:14.5px;line-height:1.6;overflow-wrap:anywhere}
.nvm-skin .pl-next:empty{display:none}
.nvm-skin .pl-next p{margin:0 0 8px}
.nvm-skin .pl-next p:last-child{margin:0}
.nvm-skin .nvm-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 24px;border:1px solid #00a3df!important;border-radius:999px!important;background:linear-gradient(135deg,#00b5ed,#0095ce)!important;color:#fff!important;font-size:14px;font-weight:600;text-transform:none;letter-spacing:0;text-decoration:none}
.nvm-skin .nvm-btn:hover{background:#008fc5!important}
.nvm-skin .nvm-btn--ghost{border-color:rgba(0,163,223,.4)!important;background:#fff!important;color:#0095ce!important}
.nvm-skin .nvm-btn--ghost:hover{border-color:#00a3df!important;background:linear-gradient(135deg,#00b5ed,#0095ce)!important;color:#fff!important}
.nvm-skin a.nvm-return-link{color:#005cc2!important;font-weight:600}
CSS;
		wp_add_inline_style('nvm-checkout-skin', $css);
	},
	30
);

/*
 * Secure Payment Link also takes Mastercard, Discover and ACH (Jesse, 22 Dec 2026). The store's own checkout snippet
 * draws Visa and Amex next to the method (.pl-card-icons, redrawn on every checkout update); these three are added
 * after it, each time. The snippet itself is not changed.
 */
add_action(
	'wp_footer',
	function () {
		if (!function_exists('is_checkout') || !is_checkout() || is_order_received_page()) {
			return;
		}
		?>
		<style>.pl-card-icons .pl-ach{display:inline-grid;place-items:center;height:23px;padding:0 7px;border:1px solid rgba(10,16,36,.2);border-radius:4px;background:#fff;color:#0a1024;font:700 11px/1 Inter,system-ui,sans-serif;letter-spacing:.04em}
		/* the Zelle logo next to its name (Jesse, 22 Dec 2026) */
		.nvm-skin #payment label[for="payment_method_alg_custom_gateway_1"]::after{content:"";display:inline-block;width:38px;height:23px;margin-left:10px;border:1px solid rgba(10,16,36,.2);border-radius:4px;background:#fff url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22%236D1ED4%22%3E%3Cpath%20d%3D%22M13.559%2024h-2.841a.483.483%200%200%201-.483-.483v-2.765H5.638a.667.667%200%200%201-.666-.666v-2.234a.67.67%200%200%201%20.142-.412l8.139-10.382h-7.25a.667.667%200%200%201-.667-.667V3.914c0-.367.299-.666.666-.666h4.23V.483c0-.266.217-.483.483-.483h2.841c.266%200%20.483.217.483.483v2.765h4.323c.367%200%20.666.299.666.666v2.137a.67.67%200%200%201-.141.41l-8.19%2010.481h7.665c.367%200%20.666.299.666.666v2.477a.667.667%200%200%201-.666.667h-4.32v2.765a.483.483%200%200%201-.483.483Z%22%2F%3E%3C%2Fsvg%3E") center/auto 15px no-repeat;box-sizing:border-box;vertical-align:middle}</style>
		<script>
		(function () {
			var base = 'https://raw.githubusercontent.com/aaronfagan/svg-credit-card-payment-icons/main/flat/';
			var more = function () {
				document.querySelectorAll('label[for="payment_method_cheque"] .pl-card-icons').forEach(function (box) {
					if (box.querySelector('.pl-more')) return;
					var add = document.createElement('span');
					add.className = 'pl-more';
					add.style.cssText = 'display:inline-flex;align-items:center;gap:6px';
					add.innerHTML = '<img src="' + base + 'mastercard.svg" alt="Mastercard" style="height:23px;width:auto">'
						+ '<img src="' + base + 'discover.svg" alt="Discover" style="height:23px;width:auto">'
						+ '<span class="pl-ach">ACH</span>';
					box.appendChild(add);
				});
			};
			var run = function () { setTimeout(more, 0); setTimeout(more, 400); };
			if (window.jQuery) {
				jQuery(function () { run(); jQuery(document.body).on('updated_checkout', run); });
			} else {
				document.addEventListener('DOMContentLoaded', run);
			}
		})();
		</script>
		<?php
	},
	99
);

/*
 * Checkout hand-off log (22 Dec 2026): when NVM turns a hand-off away it adds ?nvm-handoff=<reason> to the address it
 * sends the browser to. The last 50 of those are kept in the option pl_handoff_log (time, reason, page, items in the
 * WordPress cart, browser), so a "checkout loops back to the cart" report can be traced. Nothing personal is stored.
 */
add_action(
	'template_redirect',
	function () {
		if (empty($_GET['nvm-handoff'])) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		$log   = get_option('pl_handoff_log', array());
		$log   = is_array($log) ? $log : array();
		$log[] = array(
			'at'     => current_time('mysql'),
			'reason' => sanitize_key(wp_unslash($_GET['nvm-handoff'])), // phpcs:ignore WordPress.Security.NonceVerification
			'page'   => esc_url_raw(strtok((string) ($_SERVER['REQUEST_URI'] ?? ''), '?')),
			'cart'   => function_exists('WC') && WC()->cart ? WC()->cart->get_cart_contents_count() : null,
			'ua'     => substr(sanitize_text_field(wp_unslash($_SERVER['HTTP_USER_AGENT'] ?? '')), 0, 160),
		);
		update_option('pl_handoff_log', array_slice($log, -50), false);
	},
	0
);
