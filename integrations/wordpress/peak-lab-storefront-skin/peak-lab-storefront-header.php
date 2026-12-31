<?php
if (!defined('ABSPATH')) { exit; }

/**
 * The Peak Lab storefront's own header, menu and footer on the WordPress pages the storefront sends people to, so
 * moving between www.peaklabpeptides.com and WordPress never looks like changing website.
 *
 * Ported from StrikePoint's strikepoint-storefront-header.php, drawn from the storefront's src/components/
 * Announcement.jsx (the Winter Sale bar with its copy-code chip), Header.jsx (the white pill: menu, logo, Shop,
 * COAs, Verify, Track, Membership, FAQ, search, phone, account, cart), MobileMenu.jsx and the footer's legal lines.
 * Same sizes, colours, icons, words and links; every link goes to https://www.peaklabpeptides.com. The cart count is
 * read from WooCommerce's Store API in the browser. The theme's own header, banner and toolbar are hidden on these
 * pages, not removed.
 *
 * Pages: checkout, order-pay and thank-you; the AffiliatePress sign-up (/affiliate-signup/, page 31062) and the
 * affiliate panel (/affiliate-panel/, page 31061). The two affiliate pages also get the storefront's page head (the
 * navy band with the label's ridges) and the storefront's form design on AffiliatePress's form and panel. The
 * AffiliatePress form, its fields, checks, captcha, uploads, messages and the whole panel are untouched: only their
 * look changes.
 *
 * SWITCH (safe rollout), the same as peak-lab-checkout-skin.php, option peak_lab_skin_mode:
 *   'off'     (default) nothing changes at all.
 *   'preview' only for a browser that opened any page with ?pl-skin-preview=1 (cookie pl_skin_preview=1, 7 days);
 *             ?pl-skin-preview=0 clears it. Preview responses are never cached.
 *   'on'      for everyone.
 * Set it with: wp option update peak_lab_skin_mode preview   (or on / off)
 * Emergency off without the admin: define( 'PEAK_LAB_SKIN', false ); in wp-config.php.
 * Rollback: set the option to off, or remove this file. When it goes 'on', purge the page cache once so the two
 * affiliate pages are not served from an old copy.
 *
 * Install next to peak-lab-checkout-skin.php (wp-content/mu-plugins/ is best). No images to upload: the logo is the
 * storefront's own, https://www.peaklabpeptides.com/assets/logo.png.
 */

/* ------------------------------------------------------------ the switch (shared with the checkout skin file) */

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

/* ------------------------------------------------------------ which page */

if (!function_exists('pl_head_page')) {
	/** 'checkout' (checkout, order-pay, thank-you), 'signup', 'panel', or '' for every other page. */
	function pl_head_page() {
		$page = '';
		if (function_exists('is_checkout') && (is_checkout() || is_order_received_page())) {
			$page = 'checkout';
		} elseif (is_page(array(31062, 'affiliate-signup'))) {
			$page = 'signup';
		} elseif (is_page(array(31061, 'affiliate-panel'))) {
			$page = 'panel';
		}
		return (string) apply_filters('pl_head_page', $page);
	}
}

if (!function_exists('pl_head_applies')) {
	/** The switch allows it, and this is one of the pages above as a visitor sees it (not an editor or preview). */
	function pl_head_applies() {
		static $applies = null;
		if (null !== $applies) {
			return $applies;
		}
		if (!did_action('wp')) {
			return false;
		}
		$applies = pl_skin_live()
			&& !is_admin()
			&& !is_feed()
			&& !is_customize_preview()
			&& !isset($_GET['elementor-preview']) // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			&& '' !== pl_head_page();
		return $applies;
	}
}

if (!function_exists('pl_head_skinned')) {
	/** True when NVM's checkout skin draws this page (no theme header or footer under ours). */
	function pl_head_skinned() {
		return function_exists('pl_skin_applies') && pl_skin_applies();
	}
}

if (!function_exists('pl_head_sale_upto')) {
	/**
	 * The storefront's "Up to N% off sitewide": the best sale percentage in the catalogue, from WooCommerce's own regular
	 * and sale prices (never typed in), worked out the way the storefront does (src/data/products.js). Read without
	 * display filters, so member or bulk prices never change it. Kept for 6 hours. 0 hides the words.
	 */
	function pl_head_sale_upto() {
		$best = get_transient('pl_head_sale_upto');
		if (false === $best) {
			$best = 0;
			if (function_exists('wc_get_product_ids_on_sale')) {
				foreach (array_slice(array_map('absint', (array) wc_get_product_ids_on_sale()), 0, 400) as $id) {
					$product = wc_get_product($id);
					if (!$product || 'publish' !== $product->get_status('edit')) {
						continue;
					}
					$parent = $product->get_parent_id() ? wc_get_product($product->get_parent_id()) : $product;
					if (!$parent || 'publish' !== $parent->get_status('edit') || 'hidden' === $parent->get_catalog_visibility('edit')) {
						continue;
					}
					$regular = (float) $product->get_regular_price('edit');
					$sale    = (float) $product->get_sale_price('edit');
					if ($regular > 0 && $sale > 0 && $sale < $regular && $product->is_on_sale('edit')) {
						$best = max($best, (int) floor((1 - $sale / $regular) * 100));
					}
				}
			}
			set_transient('pl_head_sale_upto', (int) $best, 6 * HOUR_IN_SECONDS);
		}
		return (int) apply_filters('pl_head_sale_upto', (int) $best);
	}
}

if (!function_exists('pl_head_promo')) {
	/** The coupon behind the announcement: does it work now, and when does it end (null: no end date). */
	function pl_head_promo_coupon($code) {
		$id = '' !== $code && function_exists('wc_get_coupon_id_by_code') ? wc_get_coupon_id_by_code($code) : 0;
		if (!$id || 'publish' !== get_post_status($id)) {
			return array('active' => false, 'ends' => null);
		}
		$coupon  = new WC_Coupon($id);
		$expires = $coupon->get_date_expires();
		return array(
			'active' => !$expires || $expires->getTimestamp() > time(),
			'ends'   => $expires ? gmdate('Y-m-d\TH:i:s\Z', $expires->getTimestamp()) : null,
		);
	}

	/**
	 * The announcement (the storefront's src/data/promos.js, from the live store's own header text). Shown only while
	 * the coupon works in WooCommerce, so an ended or removed code is never advertised. Filter pl_head_promo to change
	 * it. $ended: also when it is over, for the storefront's question below.
	 */
	function pl_head_promo($ended = false) {
		$promo = (array) apply_filters(
			'pl_head_promo',
			array(
				'code'  => 'WINTER20',
				'tag'   => 'Winter Sale',
				'offer' => 'an extra 20% off sale price',
			)
		);
		$code = isset($promo['code']) ? (string) $promo['code'] : '';
		if (!$ended && !pl_head_promo_coupon($code)['active']) {
			return null;
		}
		return array(
			'code'  => $code,
			'tag'   => isset($promo['tag']) ? (string) $promo['tag'] : '',
			'offer' => isset($promo['offer']) ? (string) $promo['offer'] : '',
		);
	}
}

/**
 * GET /wp-json/peaklab/v1/promo: the advertised code, whether it works now and when it ends. The storefront hides its
 * announcement by it. Public: the code is printed on every page.
 */
add_action(
	'rest_api_init',
	function () {
		register_rest_route(
			'peaklab/v1',
			'/promo',
			array(
				'methods'             => 'GET',
				'permission_callback' => '__return_true',
				'callback'            => function () {
					nocache_headers();
					$code = pl_head_promo(true)['code'];
					return array('code' => $code) + pl_head_promo_coupon($code);
				},
			)
		);
	}
);

if (!function_exists('pl_head_icon')) {
	/** The storefront's lucide icons, as inline SVG. */
	function pl_head_icon($name, $size = 20, $stroke = 1.8) {
		$paths = array(
			'phone'    => '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
			'bag'      => '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
			'menu'     => '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
			'user'     => '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
			'close'    => '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
			'search'   => '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
			'chevron'  => '<path d="m9 18 6-6-6-6"/>',
			'help'     => '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
			'truck'    => '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
			'handshake' => '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
			'userround' => '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
			'badge'    => '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/>',
			'mail'     => '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
			'copy'     => '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
			'check'    => '<path d="M20 6 9 17l-5-5"/>',
		);
		if ('zap' === $name) {
			return '<svg width="' . (int) $size . '" height="' . (int) $size . '" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="' . esc_attr((string) $stroke) . '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>';
		}
		return '<svg width="' . (int) $size . '" height="' . (int) $size . '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' . esc_attr((string) $stroke) . '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' . ($paths[$name] ?? '') . '</svg>';
	}
}

/* ------------------------------------------------------------ body classes */

add_filter(
	'body_class',
	function ($classes) {
		if (pl_head_applies()) {
			$classes[] = 'pl-on';
			if (in_array(pl_head_page(), array('signup', 'panel'), true)) {
				$classes[] = 'pl-aff';
			}
		}
		return $classes;
	}
);

/* ------------------------------------------------------------ the header (and the page head on the affiliate pages) */

add_action(
	'wp_body_open',
	function () {
		if (!pl_head_applies()) {
			return;
		}
		$front = pl_skin_front();
		$to    = function ($path) use ($front) {
			return esc_url($front . $path);
		};
		$logo  = esc_url(pl_skin_logo());
		$promo = pl_head_promo();
		$upto  = $promo ? pl_head_sale_upto() : 0;

		// Header.jsx
		$nav = array(
			'Shop'              => '/shop',
			'COAs'              => '/coa',
			'Verify'            => '/verify',
			'Track'             => '/track-order',
			'Membership'        => '/membership',
			'FAQ'               => '/faq',
		);
		// MobileMenu.jsx
		$main = array(
			array('/shop', 'Shop', 'Every vial and atomizer'),
			array('/membership', 'Membership', '20% off every order'),
			array('/coa', 'COAs', 'Lot-specific lab results'),
			array('/verify', 'Verify', 'Look up your batch or order'),
		);
		$more = array(
			array('/faq', 'FAQ', 'help'),
			array('/track-order', 'Track', 'truck'),
			array('/affiliates', 'Affiliates', 'handshake'),
			array('/account', 'Account', 'userround'),
		);

		$code_button = function ($compact) use ($promo) {
			$code = esc_attr($promo['code']);
			return '<button type="button" class="pl-code' . ($compact ? ' is-compact' : '') . '" data-code="' . $code . '" aria-label="Copy discount code ' . $code . '">'
				. '<span class="pl-code__text">' . esc_html($promo['code']) . '</span>'
				. '<span class="pl-code__icon" aria-hidden="true"><i class="pl-code__copy">' . pl_head_icon('copy', 14, 2.4) . '</i><i class="pl-code__done">' . pl_head_icon('check', 14, 3) . '</i></span>'
				. '<span class="pl-sr" aria-live="polite"></span>'
				. '</button>';
		};
		// phpcs:disable WordPress.Security.EscapeOutput.OutputNotEscaped -- icons are constants, links go through esc_url
		?>
		<div class="pl-head">
			<?php if ($promo) : ?>
				<aside class="pl-sale" aria-label="<?php echo esc_attr($promo['tag']); ?>">
					<div class="pl-sale__wide">
						<span class="pl-sale__text">
							<span class="pl-sale__tag"><?php echo pl_head_icon('zap', 13, 2.6); ?><?php echo esc_html($promo['tag']); ?></span>
							<span><?php if ($upto > 0) : ?>Up to <strong><?php echo (int) $upto; ?>% off</strong> sitewide, plus <?php endif; ?><strong><?php echo esc_html($promo['offer']); ?></strong></span>
						</span>
						<span class="pl-sale__use">Use code</span>
						<?php echo $code_button(false); ?>
					</div>
					<div class="pl-sale__narrow">
						<p class="pl-sale__line">
							<span class="pl-sale__tag"><?php echo pl_head_icon('zap', 11, 2.6); ?><?php echo esc_html($promo['tag']); ?></span>
							<?php if ($upto > 0) : ?><span>Up to <strong><?php echo (int) $upto; ?>% off</strong> sitewide</span><?php endif; ?>
						</p>
						<p class="pl-sale__line">
							<span>+ <strong><?php echo esc_html($promo['offer']); ?></strong></span>
							<?php echo $code_button(true); ?>
						</p>
					</div>
				</aside>
			<?php endif; ?>
			<header class="pl-bar" id="pl-bar">
				<div class="pl-wrap">
					<div class="pl-pill">
						<button type="button" class="pl-round pl-open" aria-label="Open menu" aria-expanded="false" aria-controls="pl-menu"><?php echo pl_head_icon('menu', 21); ?></button>
						<a class="pl-logo" href="<?php echo $to('/'); ?>" aria-label="Peak Lab Peptides home"><img src="<?php echo $logo; ?>" alt="Peak Lab Peptides" width="104" height="55"></a>
						<nav class="pl-nav" aria-label="Primary navigation">
							<?php foreach ($nav as $label => $path) : ?>
								<a href="<?php echo $to($path); ?>"><?php echo esc_html($label); ?></a>
							<?php endforeach; ?>
						</nav>
						<div class="pl-tools">
							<a class="pl-phone" href="tel:6055242800" aria-label="Call Peak Lab Peptides"><?php echo pl_head_icon('phone', 16); ?><span>605-524-2800</span></a>
							<a class="pl-round pl-account" href="<?php echo $to('/account'); ?>" aria-label="Your account"><?php echo pl_head_icon('user', 19); ?></a>
							<a class="pl-cart" href="<?php echo $to('/cart'); ?>" aria-label="Open cart, 0 items"><?php echo pl_head_icon('bag', 19); ?><span class="pl-cart__count">0</span></a>
						</div>
					</div>
				</div>
			</header>
			<div class="pl-menu" id="pl-menu" aria-hidden="true" inert>
				<div class="pl-wrap pl-menu__top">
					<img src="<?php echo $logo; ?>" alt="Peak Lab Peptides" width="104" height="55">
					<button type="button" class="pl-menu__close" aria-label="Close menu"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
				</div>
				<nav class="pl-wrap pl-menu__body" aria-label="Mobile">
					<ul class="pl-menu__main">
						<?php foreach ($main as $item) : ?>
							<li><a href="<?php echo $to($item[0]); ?>"><span><strong><?php echo esc_html($item[1]); ?></strong><small><?php echo esc_html($item[2]); ?></small></span><?php echo pl_head_icon('chevron', 20, 2); ?></a></li>
						<?php endforeach; ?>
					</ul>
					<ul class="pl-menu__more">
						<?php foreach ($more as $item) : ?>
							<li><a href="<?php echo $to($item[0]); ?>"><?php echo pl_head_icon($item[2], 18, 2); ?><?php echo esc_html($item[1]); ?></a></li>
						<?php endforeach; ?>
					</ul>
					<p class="pl-menu__trust"><?php echo pl_head_icon('badge', 16, 2); ?>Third-party tested &middot; Same-day shipping, Mon&ndash;Fri</p>
				</nav>
				<div class="pl-wrap pl-menu__contact">
					<a href="tel:6055242800"><?php echo pl_head_icon('phone', 16, 2); ?><span>605-524-2800</span></a>
					<a href="mailto:support@peaklabpeptides.com"><?php echo pl_head_icon('mail', 16, 2); ?>Email us</a>
				</div>
			</div>
		</div>
		<?php
		// The storefront's page head (PageKit.jsx PageHead) on the two affiliate pages.
		$page = pl_head_page();
		if ('signup' === $page || 'panel' === $page) {
			if ('signup' === $page) {
				$title = 'Become an Affiliate';
				$lead  = 'Register for free and get approved to start earning.';
			} else {
				$title = is_user_logged_in() ? 'Affiliate dashboard' : 'Affiliate login';
				$lead  = 'Track referrals, earnings, and payouts in your affiliate dashboard.';
			}
			?>
			<header class="pl-band">
				<svg class="pl-ridges" viewBox="0 0 1440 320" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
					<defs>
						<linearGradient id="pl-ridge-back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e9bff" stop-opacity=".5"/><stop offset="1" stop-color="#005cc2" stop-opacity="0"/></linearGradient>
						<linearGradient id="pl-ridge-mid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b4c9c"/><stop offset="1" stop-color="#06245a"/></linearGradient>
						<linearGradient id="pl-ridge-line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4fb4ff" stop-opacity="0"/><stop offset=".55" stop-color="#4fb4ff"/><stop offset="1" stop-color="#bfe3ff"/></linearGradient>
					</defs>
					<path fill="url(#pl-ridge-back)" d="M520 320 C640 296 720 236 792 186 C812 206 850 216 884 204 C960 176 1044 96 1104 34 C1128 70 1160 106 1204 124 C1224 132 1240 132 1256 126 C1300 108 1336 90 1370 72 C1390 96 1412 116 1440 128 V320Z"/>
					<path fill="none" stroke="url(#pl-ridge-line)" stroke-width="2.5" d="M520 320 C640 296 720 236 792 186 C812 206 850 216 884 204 C960 176 1044 96 1104 34 C1128 70 1160 106 1204 124 C1224 132 1240 132 1256 126 C1300 108 1336 90 1370 72 C1390 96 1412 116 1440 128"/>
					<path fill="url(#pl-ridge-mid)" d="M380 320 C560 312 700 284 814 246 C840 262 880 268 912 262 C1000 240 1092 196 1170 148 C1196 182 1236 214 1290 222 C1340 222 1390 198 1440 172 V320Z"/>
					<path fill="none" stroke="url(#pl-ridge-line)" stroke-width="1.5" stroke-opacity=".6" d="M380 320 C560 312 700 284 814 246 C840 262 880 268 912 262 C1000 240 1092 196 1170 148 C1196 182 1236 214 1290 222 C1340 222 1390 198 1440 172"/>
				</svg>
				<div class="pl-wrap">
					<h1><?php echo esc_html($title); ?></h1>
					<div class="pl-band__text"><p><?php echo esc_html($lead); ?></p></div>
				</div>
			</header>
			<?php
		}
		// phpcs:enable
	},
	5
);

/* ------------------------------------------------------------ the footer's legal lines */

add_action(
	'wp_footer',
	function () {
		if (!pl_head_applies()) {
			return;
		}
		// Only where the theme's footer is not on the page: the affiliate pages (hidden there) and the skinned checkout.
		if ('checkout' === pl_head_page() && !pl_head_skinned()) {
			return;
		}
		?>
		<footer class="pl-foot">
			<div class="pl-wrap">
				<p>All products are for research and development use only. Not for human consumption. These statements have not been evaluated by the FDA, and products are not intended to diagnose, treat, cure or prevent any disease. Peak Lab Peptides LLC is a chemical supplier, not a 503A compounding pharmacy or 503B outsourcing facility. Products are sold for research, laboratory or analytical purposes only.</p>
				<div class="pl-foot__row">
					<span>&copy; <?php echo esc_html(gmdate('Y')); ?> Peak Lab Peptides. All rights reserved.</span>
					<span>Products intended for laboratory research use only.</span>
				</div>
			</div>
		</footer>
		<?php
	},
	5
);

/* ------------------------------------------------------------ style */

add_action(
	'wp_enqueue_scripts',
	function () {
		if (!pl_head_applies()) {
			return;
		}
		wp_enqueue_style('pl-head-font', 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Inter:wght@400;500;600;700&display=swap', array(), null); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion
		$css = <<<'CSS'
/* the theme's own header, banner and phone toolbar step aside on these pages */
body.pl-on header.whb-header,body.pl-on .whb-clone,body.pl-on .whb-sticky-prepared > .whb-main-header,body.pl-on .header-banner,body.pl-on .wd-toolbar{display:none!important}
body.pl-on .website-wrapper{margin-top:0!important;padding-top:0!important}
body.pl-on.sticky-toolbar-on{padding-bottom:0!important}
body.pl-on{overflow-x:clip}

/* shared */
.pl-head,.pl-band,.pl-foot{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
.pl-head{display:contents}
.pl-head *,.pl-band *,.pl-foot *{box-sizing:border-box;font-family:Inter,system-ui,sans-serif;text-transform:none;text-shadow:none;letter-spacing:normal}
.pl-head [hidden]{display:none!important}
.pl-head svg,.pl-band svg{display:block;flex:none}
body .pl-head ul,body .pl-head ol{list-style:none;margin:0;padding:0}
body .pl-head li,body .pl-head p{margin:0;padding:0}
body .pl-head a{color:#0a1024;text-decoration:none}
body .pl-head button{appearance:none;-webkit-appearance:none;min-width:0;min-height:0;height:auto;margin:0;border:0;padding:0;background:transparent;box-shadow:none;color:inherit;font:inherit;line-height:inherit;cursor:pointer;transform:none;text-align:inherit}
body .pl-head i{font-style:normal}
.pl-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.pl-wrap{position:relative;width:100%;max-width:calc(1300px + 2 * clamp(16px,4vw,40px));margin-left:auto;margin-right:auto;padding-left:clamp(16px,4vw,40px);padding-right:clamp(16px,4vw,40px)}
.pl-head :focus-visible,.pl-band :focus-visible{outline:2px solid #1e9bff;outline-offset:4px;border-radius:8px}

/* Announcement.jsx: the sale bar */
.pl-sale{position:relative;overflow:hidden;height:64px;color:#fff;background:linear-gradient(100deg,#0a1024 0%,#0b3fa8 30%,#1e9bff 50%,#0b3fa8 70%,#0a1024 100%);background-size:220% 100%;animation:pl-sheen 9s ease-in-out infinite;box-shadow:inset 0 -1px 0 rgb(255 255 255/.12)}
@keyframes pl-sheen{0%,100%{background-position:0% 0}50%{background-position:100% 0}}
.pl-sale__wide{display:none;height:100%;align-items:center;justify-content:center;gap:16px;padding:0 clamp(16px,4vw,40px)}
.pl-sale__text{display:inline-flex;align-items:center;gap:9px;white-space:nowrap;font-size:13px;font-weight:500;color:#fff}
body .pl-head .pl-sale strong{font-weight:800;color:#fff;text-shadow:0 0 14px rgb(140 210 255/.8)}
body .pl-head .pl-sale__tag{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:#fff;color:#0a1024;font-family:Archivo,sans-serif;font-size:12px;font-weight:800;line-height:1.2;letter-spacing:.08em;text-transform:uppercase;text-shadow:none}
.pl-sale__tag svg{color:#f5b301}
.pl-sale__use{display:none;font-size:13px;font-weight:600;color:rgb(255 255 255/.8)}
body .pl-head .pl-code{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 6px 0 12px;border:1.5px dashed rgb(255 255 255/.85);border-radius:999px;background:rgb(255 255 255/.12);color:#fff;font-family:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace;font-size:13.5px;font-weight:800;line-height:1;letter-spacing:.08em;cursor:pointer;transition:background-color .25s,transform .25s cubic-bezier(.16,1,.3,1),border-color .25s}
body .pl-head .pl-code:hover{background:rgb(255 255 255/.22);transform:translateY(-1px);color:#fff}
body .pl-head .pl-code:focus-visible{outline:2px solid #fff;outline-offset:2px}
.pl-code .pl-code__text{min-width:9ch;text-align:center;font-family:inherit;letter-spacing:.08em}
.pl-code__icon{display:grid;place-items:center;width:22px;height:22px;border-radius:999px;background:#fff;color:#005cc2}
.pl-code__icon i{display:grid;place-items:center}
.pl-code__done,.pl-code.is-copied .pl-code__copy{display:none!important}
.pl-code.is-copied .pl-code__done{display:grid!important}
body .pl-head .pl-code.is-copied{border-style:solid;border-color:#34d399;background:rgb(52 211 153/.22)}
.pl-code.is-copied .pl-code__icon{background:#34d399;color:#fff}
body .pl-head .pl-code.is-compact{height:24px;padding:0 3px 0 9px;gap:6px;font-size:11.5px}
.pl-code.is-compact .pl-code__icon{width:18px;height:18px}
.pl-code.is-compact .pl-code__icon svg{width:11px;height:11px}
.pl-sale__narrow{display:flex;height:100%;flex-direction:column;justify-content:center;gap:5px;padding:0 12px}
body .pl-head .pl-sale__line{display:flex;align-items:center;justify-content:center;gap:8px;margin:0;white-space:nowrap;font-size:12.5px;font-weight:500;line-height:1;color:#fff}
body .pl-head .pl-sale__narrow .pl-sale__tag{padding:3px 8px;font-size:10.5px}
@media (min-width:768px){.pl-sale{height:46px}.pl-sale__wide{display:flex}.pl-sale__narrow{display:none}}
@media (min-width:1024px){.pl-sale__wide{gap:20px}.pl-sale__text{gap:12px;font-size:14px}.pl-sale__use{display:inline}}
@media (prefers-reduced-motion:reduce){.pl-sale{animation:none}}

/* Header.jsx: the white pill */
.pl-bar{position:sticky;top:0;z-index:390;padding-top:12px;transition:transform .42s cubic-bezier(.16,1,.3,1)}
.pl-bar.is-hidden{transform:translateY(-120%)}
.admin-bar .pl-bar{top:32px}
@media (max-width:782px){.admin-bar .pl-bar{top:46px}}
@media (max-width:600px){.admin-bar .pl-bar{top:0}}
.pl-pill{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;height:64px;padding:0 8px;border:1px solid rgb(10 16 36/.08);border-radius:999px;background:rgb(255 255 255/.96);-webkit-backdrop-filter:saturate(1.4) blur(14px);backdrop-filter:saturate(1.4) blur(14px);box-shadow:0 10px 30px -22px rgb(10 16 36/.45);transition:box-shadow .3s,background-color .3s}
.pl-bar.is-scrolled .pl-pill{background:rgb(255 255 255/.95);box-shadow:0 18px 40px -24px rgb(10 16 36/.5)}
body .pl-head .pl-round{display:grid;place-items:center;width:40px;height:40px;border:1px solid rgb(10 16 36/.1);border-radius:999px;background:#fff;color:#0a1024;transition:border-color .3s,background-color .3s,color .3s}
body .pl-head .pl-round:hover{border-color:rgb(30 155 255/.3);background:rgb(30 155 255/.1);color:#005cc2}
.pl-open{justify-self:start}
body .pl-head .pl-logo{display:flex;align-items:center;justify-self:center;min-height:44px;flex:none}
body .pl-head .pl-logo img{display:block;width:auto;max-width:none;height:48px;object-fit:contain}
.pl-nav{display:none;align-items:center;gap:2px}
body .pl-head .pl-nav a{padding:8px 12px;border-radius:999px;font-size:13px;font-weight:600;line-height:1.5;white-space:nowrap;color:#0a1024;transition:color .3s,background-color .3s}
body .pl-head .pl-nav a:hover{background:rgb(30 155 255/.08);color:#005cc2}
.pl-tools{display:flex;align-items:center;justify-self:end;gap:8px;flex:none}
body .pl-head .pl-find{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:40px;height:40px;border:1px solid rgb(10 16 36/.1);border-radius:999px;background:#fff;color:#0a1024;transition:border-color .2s,background-color .2s,color .2s}
body .pl-head .pl-find:hover,body .pl-head .pl-find[aria-expanded=true]{border-color:rgb(30 155 255/.35);background:rgb(30 155 255/.06);color:#005cc2}
.pl-find span{display:none}
body .pl-head .pl-phone{display:none;align-items:center;gap:8px;padding:10px 14px;border:1px solid rgb(30 155 255/.2);border-radius:999px;background:rgb(30 155 255/.04);font-size:13px;font-weight:600;line-height:1.25;color:#0a1024;transition:border-color .3s,background-color .3s,color .3s}
body .pl-head .pl-phone:hover{border-color:rgb(30 155 255/.4);background:rgb(30 155 255/.1);color:#005cc2}
.pl-phone svg{color:#005cc2;transition:transform .3s}
.pl-phone:hover svg{transform:rotate(-12deg)}
.pl-phone span{white-space:nowrap;font-variant-numeric:tabular-nums}
body .pl-head .pl-account{display:none}
body .pl-head .pl-cart{position:relative;display:grid;place-items:center;width:40px;height:40px;border:1px solid #1e9bff;border-radius:999px;background:linear-gradient(135deg,#1e9bff,#005cc2);color:#fff;transition:box-shadow .3s,transform .3s}
body .pl-head .pl-cart:hover{box-shadow:0 4px 16px rgb(30 155 255/.25);color:#fff}
.pl-cart svg{transition:transform .3s}
.pl-cart:hover svg{transform:scale(1.1)}
body .pl-head .pl-cart__count{position:absolute;right:-4px;top:-4px;display:grid;place-items:center;height:20px;min-width:20px;padding:0 4px;border:2px solid #fff;border-radius:999px;background:#0a1024;color:#fff;font-size:10px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
@media (min-width:640px){
.pl-pill{padding:0 10px}
body .pl-head .pl-round,body .pl-head .pl-find,body .pl-head .pl-cart{width:44px;height:44px}
body .pl-head .pl-logo img{height:52px}
body .pl-head .pl-account{display:grid}
}
@media (min-width:1024px){
.pl-pill{display:flex;justify-content:space-between;padding-left:20px}
body .pl-head .pl-open{display:none}
.pl-nav{display:flex}
}
@media (min-width:1280px){
body .pl-head .pl-find{width:188px;justify-content:flex-start;padding:0 14px;background:#f5f7fb;color:#545c72;font-size:13px;font-weight:500}
.pl-find span{display:inline}
body .pl-head .pl-phone{display:inline-flex}
}

/* HeaderSearch.jsx: the search panel (the search itself runs on the storefront's shop page) */
.pl-search{position:absolute;top:calc(100% + 10px);right:clamp(16px,4vw,40px);width:min(560px,calc(100% - 2 * clamp(16px,4vw,40px)));overflow:hidden;border:1px solid rgb(10 16 36/.08);border-radius:24px;background:#fff;box-shadow:0 30px 60px -30px rgb(10 16 36/.45)}
.pl-search form{display:flex;align-items:center;gap:10px;margin:0;padding:6px 8px 6px 18px;color:#005cc2}
body .pl-head .pl-search input{flex:1;min-width:0;width:auto;height:48px;margin:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;color:#0a1024;font-size:16px;outline:0}
body .pl-head .pl-search input::placeholder{color:#545c72;opacity:1}
body .pl-head .pl-search input::-webkit-search-cancel-button{display:none}
body .pl-head .pl-search__shut{display:grid;place-items:center;width:40px;height:40px;border-radius:999px;color:#545c72}
body .pl-head .pl-search__shut:hover{background:#f5f7fb;color:#0a1024}
@media (max-width:639px){.pl-search{left:12px;right:12px;width:auto}}

/* MobileMenu.jsx */
.pl-menu{position:fixed;inset:0;z-index:99990;display:flex;flex-direction:column;background:#fff;transform:translateY(-102%);visibility:hidden;transition:transform .6s cubic-bezier(.16,1,.3,1),visibility 0s .6s}
.pl-menu.on{transform:none;visibility:visible;transition:transform .6s cubic-bezier(.16,1,.3,1)}
.admin-bar .pl-menu{top:32px}
@media (max-width:782px){.admin-bar .pl-menu{top:46px}}
.pl-menu__top{display:flex;align-items:center;justify-content:space-between;height:76px;flex:none;border-bottom:1px solid rgb(10 16 36/.07)}
.pl-menu__top img{display:block;width:auto;height:44px;object-fit:contain}
body .pl-head .pl-menu__close{display:grid;place-items:center;width:44px;height:44px;border:1px solid rgb(10 16 36/.1);border-radius:999px;color:#0a1024}
.pl-menu__body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-top:18px;padding-bottom:18px}
body .pl-head .pl-menu__main{margin-top:10px}
body .pl-head .pl-menu__main a{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px;padding:10px 2px;border-bottom:1px solid rgb(10 16 36/.07);color:#0a1024}
body .pl-head .pl-menu__main strong{display:block;font-family:Archivo,sans-serif;font-size:22px;font-weight:700;line-height:1.3;letter-spacing:-.03em;color:#0a1024}
body .pl-head .pl-menu__main small{display:block;margin-top:1px;font-size:13px;line-height:1.4;color:#545c72}
.pl-menu__main svg{color:rgb(10 16 36/.35)}
.pl-menu__main a:hover svg,.pl-menu__main a:active svg{color:#005cc2}
body .pl-head .pl-menu__more{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:18px}
body .pl-head .pl-menu__more a{display:flex;align-items:center;gap:10px;min-height:50px;padding:0 14px;border-radius:14px;background:#f5f7fb;font-size:14.5px;font-weight:600;color:#0a1024}
.pl-menu__more svg{color:#005cc2}
body .pl-head .pl-menu__trust{display:flex;align-items:center;gap:8px;margin-top:18px;font-size:12.5px;line-height:1.5;color:#545c72}
.pl-menu__trust svg{color:#005cc2}
.pl-menu__contact{display:grid;grid-template-columns:1fr 1fr;gap:8px;flex:none;border-top:1px solid rgb(10 16 36/.07);padding-top:12px;padding-bottom:max(14px,env(safe-area-inset-bottom))}
body .pl-head .pl-menu__contact a{display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;border:1px solid rgb(10 16 36/.12);border-radius:999px;font-size:14px;font-weight:600;color:#0a1024}
html:has(.pl-menu.on){overflow:hidden}
@media (min-width:1024px){.pl-menu{display:none}}

/* PageKit.jsx PageHead: the navy band with the label's ridges, under the floating header */
.pl-band{position:relative;isolation:isolate;overflow:hidden;margin-top:-76px;background:radial-gradient(90% 130% at 85% 0%,#0f3f86 0%,transparent 60%),linear-gradient(115deg,#070d20 20%,#0a1f4a);color:#fff}
.pl-band .pl-wrap{display:flex;min-height:clamp(330px,34vw,440px);flex-direction:column;align-items:flex-start;justify-content:center;padding-top:120px;padding-bottom:52px}
.pl-band .pl-ridges{position:absolute;left:0;right:0;bottom:0;z-index:-1;width:100%;height:78%}
body .pl-band h1{max-width:19ch;margin:0;padding:0;font-family:Archivo,sans-serif!important;font-variation-settings:"wdth" 108;font-size:clamp(2.3rem,5vw,4rem);font-weight:700;line-height:1.04;letter-spacing:-.04em;text-wrap:balance;text-transform:none;color:#fff}
.pl-band__text{max-width:60ch;margin-top:16px}
body .pl-band .pl-band__text p{margin:0;font-size:clamp(16px,1.3vw,18px);line-height:1.65;color:rgb(255 255 255/.84)}
@media (max-width:767px){.pl-band .pl-ridges{height:120px}}

/* the footer's legal lines */
.pl-foot{background:#fff;border-top:1px solid rgb(10 16 36/.06);color:rgb(10 16 36/.7)}
.pl-foot .pl-wrap{padding-top:20px;padding-bottom:24px}
body .pl-foot p{margin:0;font-size:12.5px;line-height:1.625;color:rgb(10 16 36/.7)}
.pl-foot__row{display:flex;flex-direction:column;justify-content:space-between;gap:8px;margin-top:20px;padding-top:16px;border-top:1px solid rgb(10 16 36/.06);font-size:12.5px;line-height:1.5}
@media (min-width:640px){.pl-foot__row{flex-direction:row;align-items:center}}

/* ---- the affiliate pages: white page, the storefront's cards, fields and buttons on AffiliatePress ---- */
body.pl-aff{
--ap-primary-r:0;--ap-primary-g:149;--ap-primary-b:206;
--ap-primary-color:#0095ce;--ap-front-primary-color:#0095ce;--ap-primary-color-hover:#008fc5;--ap-color-primary-dark-2:#008fc5;
--ap-primary-hover-bg-color:rgba(0,149,206,.06);--ap-color-primary-rgb-color:rgb(0,149,206);
--ap-color-primary-light-3:#1e9bff;--ap-color-primary-light-5:#4fb4ff;--ap-front-color-primary-light-5:#4fb4ff;--ap-color-primary-light-7:#9ad6ff;--ap-color-primary-light-8:#cfe7ff;--ap-color-primary-light-9:#e8f1fc;
--ap-color-primary-rgb-border:rgba(0,149,206,.2);--ap-color-primary-color-opacity-5:rgba(0,149,206,.05);--ap-color-primary-color-opacity-6:rgba(0,149,206,.06);--ap-color-primary-color-opacity-1:rgba(0,149,206,.1);
--ap-front-title-color:#0a1024;--ap-title-color:#0a1024;--ap-heading-color:#0a1024;
--ap-front-content-color:#545c72;--ap-content-color:#545c72;--ap-placeholder-color:#545c72;
--ap-front-primary-font:Inter;--ap-primary-font:Inter;
--ap-front-border-color:rgba(10,16,36,.2);
--el-color-primary:#0095ce;--el-input-focus-border-color:#005cc2;--el-input-focus-border-shadow:rgba(30,155,255,.35)
}
body.pl-aff,body.pl-aff .website-wrapper,body.pl-aff .main-page-wrapper{background:#fff!important}
body.pl-aff .wd-footer,body.pl-aff .wd-prefooter,body.pl-aff .scrollToTop,body.pl-aff .wd-page-title{display:none!important}
body.pl-aff .main-page-wrapper{margin:0!important;padding:0!important}
body.pl-aff #main-content{width:100%!important;max-width:calc(1300px + 2 * clamp(16px,4vw,40px))!important;margin:0 auto!important;padding:32px clamp(16px,4vw,40px) 56px!important}
body.pl-aff #main-content .wd-content-area{width:100%;max-width:100%;flex-basis:100%}
body.pl-aff .ap-front-reg-container,body.pl-aff .ap-front-reg-container *,body.pl-aff .affiliatepress_container_dynamic_class,body.pl-aff .affiliatepress_container_dynamic_class *{font-family:Inter,system-ui,sans-serif!important}
/* the sign-up and login card: the storefront's account card */
body.pl-aff .ap-front-reg-container,body.pl-aff .ap-main-reg-card-container{width:auto!important;max-width:none!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}
body.pl-aff .ap-main-reg-frm-body{width:100%!important;max-width:720px!important;margin:0 auto!important;padding:20px!important;border:1px solid rgba(10,16,36,.1)!important;border-radius:18px!important;background:#fff!important;box-shadow:none!important}
/* the plugin hides a form with an inline style: leave that one hidden */
body.pl-aff .ap-front-reg-container .ap-main-reg-card-container{width:100%!important;max-width:720px!important;margin:0 auto!important;overflow:visible!important;box-sizing:border-box!important}
body.pl-aff .ap-front-reg-container .ap-main-reg-card-container div.ap-main-reg-frm-body,body.pl-aff .affiliatepress_container_dynamic_class div.ap-main-reg-frm-body{box-sizing:border-box!important;width:100%!important;max-width:720px!important;padding:clamp(20px,4vw,36px)!important}
body.pl-aff .ap-main-reg-frm-body form:not([style*="none"]){display:grid!important;grid-template-columns:minmax(0,1fr);gap:18px 16px!important}
body.pl-aff .ap-main-reg-frm-body form > *{min-width:0;margin:0!important;grid-column:1/-1}
body.pl-aff .ap-main-reg-frm-body form > div:not([class]):not(:has(*)){display:none}
body.pl-aff .ap-single-field__form,body.pl-aff .el-form-item{margin:0!important;padding:0!important}
body.pl-aff .ap-front-page-title{color:#0a1024!important;font-family:Archivo,sans-serif!important;font-size:25px!important;font-weight:700!important;line-height:1.15!important;letter-spacing:-.035em!important;text-align:left!important}
body.pl-aff .ap-front-page-sub-title{margin-top:-10px!important;color:#545c72!important;font-size:15px!important;line-height:1.6!important;text-align:left!important}
body.pl-aff .el-form-item__label{display:block!important;height:auto!important;margin:0 0 6px!important;padding:0!important;line-height:1.4!important;text-align:left!important}
body.pl-aff .el-form-item__label,body.pl-aff .el-form-item__label .ap-form-label{color:#0a1024!important;font-size:13.5px!important;font-weight:600!important}
body.pl-aff .el-form-item__label::after,body.pl-aff .el-form-item__label::before{color:#dc2626!important}
body.pl-aff .ap-front-reg-container .el-input,body.pl-aff .affiliatepress_container_dynamic_class .ap-main-reg-frm-body .el-input{height:48px!important}
body.pl-aff .ap-main-reg-frm-body .el-input__wrapper,body.pl-aff .ap-main-reg-frm-body .el-textarea__inner,body.pl-aff .ap-main-reg-frm-body .el-select__wrapper{border:0!important;border-radius:12px!important;background:#fff!important;box-shadow:0 0 0 1px rgba(10,16,36,.2)!important;transition:box-shadow .15s}
body.pl-aff .ap-main-reg-frm-body .el-input__wrapper,body.pl-aff .ap-main-reg-frm-body .el-select__wrapper{min-height:48px!important;padding:0 14px!important}
body.pl-aff .ap-main-reg-frm-body .el-input__inner{height:46px!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;color:#0a1024!important;font-size:16px!important}
body.pl-aff .ap-main-reg-frm-body .el-textarea__inner{min-height:120px!important;padding:12px 14px!important;color:#0a1024!important;font-size:16px!important;line-height:1.5!important}
body.pl-aff .el-input__inner::placeholder,body.pl-aff .el-textarea__inner::placeholder{color:#545c72!important;opacity:1}
body.pl-aff .ap-main-reg-frm-body .el-input__wrapper.is-focus,body.pl-aff .ap-main-reg-frm-body .el-input__wrapper:focus-within,body.pl-aff .ap-main-reg-frm-body .el-textarea__inner:focus,body.pl-aff .ap-main-reg-frm-body .el-select__wrapper.is-focused{box-shadow:0 0 0 1px #005cc2,0 0 0 3px rgba(30,155,255,.35)!important}
body.pl-aff .el-input__wrapper:has(input[readonly]){background:#f5f7fb!important}
body.pl-aff .el-input__inner[readonly]{color:#545c72!important;cursor:not-allowed}
body.pl-aff .el-form-item.is-error .el-input__wrapper,body.pl-aff .el-form-item.is-error .el-textarea__inner{box-shadow:0 0 0 1px #dc2626!important}
body.pl-aff .el-form-item__error{position:static!important;padding:6px 0 0!important;color:#dc2626!important;font-size:13px!important;line-height:1.35!important}
body.pl-aff .ap-main-reg-frm-body label.el-checkbox{display:flex!important;align-items:flex-start;gap:10px;height:auto!important;margin:0!important;white-space:normal!important}
body.pl-aff .el-checkbox__inner{width:18px!important;height:18px!important;border:1px solid rgba(10,16,36,.35)!important;border-radius:5px!important;background:#fff!important}
body.pl-aff .el-checkbox__input.is-checked .el-checkbox__inner,body.pl-aff .is-checked .el-checkbox__inner{border-color:#005cc2!important;background:#005cc2!important}
body.pl-aff .el-radio__input.is-checked .el-radio__inner{border-color:#005cc2!important;background:#005cc2!important}
body.pl-aff .ap-main-reg-frm-body .el-checkbox__label{padding:0!important;color:#545c72!important;font-size:14.5px!important;font-weight:400!important;line-height:1.5!important}
body.pl-aff .ap-main-reg-frm-body .el-checkbox__label a,body.pl-aff .ap-main-reg-frm-body a.el-link,body.pl-aff .ap-acnt-link{color:#005cc2!important;font-weight:600!important;text-decoration:underline!important;text-underline-offset:4px}
body.pl-aff .ap-main-reg-frm-body form > div:has(> .ap-single-field__form ~ .ap-single-field__form){display:grid;gap:18px 16px}
body.pl-aff .ap-simple--file-upload{border-radius:12px!important;border-color:rgba(10,16,36,.2)!important}
/* the storefront's blue pill buttons */
body.pl-aff .ap-btn--primary:not(.ap-border-btn):not(.ap-red-btn){min-height:48px!important;height:auto!important;padding:10px 28px!important;border:1px solid #00a3df!important;border-radius:999px!important;background:linear-gradient(135deg,#00b5ed,#0095ce)!important;box-shadow:none!important;color:#fff!important;transition:box-shadow .3s,background .3s}
body.pl-aff .ap-btn--primary:not(.ap-border-btn):not(.ap-red-btn):hover{background:#008fc5!important;box-shadow:0 5px 18px rgba(0,163,223,.25)!important}
body.pl-aff .ap-btn--primary .ap-btn__label{color:inherit!important;font-size:14px!important;font-weight:600!important;letter-spacing:0!important;text-transform:none!important}
body.pl-aff .ap-btn--second,body.pl-aff .ap-border-btn{border-radius:999px!important}
body.pl-aff .ap-main-reg-frm-body .ap-btn--primary{width:100%!important;margin:4px 0 0!important}
body.pl-aff .ap-frm-btn{text-align:left!important}
body.pl-aff .ap-frm-account-link-upper{justify-content:flex-start!important;gap:6px;padding:18px 0 0!important;border-top:1px solid rgba(10,16,36,.1);color:#545c72!important;font-size:14.5px!important}
body.pl-aff .ap-frm-account-link-upper *{font-size:14.5px!important}
body.pl-aff .ap-front-toast-notification{width:auto!important;padding:14px 18px!important;border:0!important;border-radius:14px!important}
body.pl-aff .ap-front-toast-notification.--ap-error{background:#fef2f2!important}
body.pl-aff .ap-front-toast-notification.--ap-success{background:#e8f1fc!important}
body.pl-aff .ap-front-toast-notification p{margin:0!important;font-size:14.5px!important;line-height:1.5!important}
body.pl-aff .ap-front-toast-notification.--ap-error p{color:#b91c1c!important}
body.pl-aff .ap-front-toast-notification.--ap-success p{color:#0a1024!important}
/* the affiliate panel: cards like the storefront's account area */
body.pl-aff .ap-welcome-container,body.pl-aff .ap-affiliate-panel-container,body.pl-aff .ap-affiliate-panel-sidebar{border-color:rgba(10,16,36,.1)!important;border-radius:18px!important}
body.pl-aff .ap-box-card,body.pl-aff .ap-chart-data-card{border:1px solid rgba(10,16,36,.08)!important;border-radius:18px!important;background:#f5f7fb!important;box-shadow:none!important}
body.pl-aff .ap-affiliate-panel-sidebar .ap-affiliate-menu-item-active,body.pl-aff .ap-affiliate-panel-sidebar .ap-affiliate-menu-item-active *{color:#fff!important}
body.pl-aff .ap-affiliate-panel .el-input__wrapper,body.pl-aff .ap-affiliate-panel .el-range-editor{border-radius:12px!important}
body.pl-aff .ap-affiliate-panel .el-table th.el-table__cell{color:#545c72!important;font-weight:600!important}
@media (min-width:640px){
body.pl-aff #main-content{padding-top:56px!important;padding-bottom:80px!important}
body.pl-aff .ap-main-reg-frm-body{padding:36px!important}
body.pl-aff .ap-main-reg-frm-body form:not([style*="none"]):has(textarea){grid-template-columns:repeat(2,minmax(0,1fr))}
body.pl-aff .ap-main-reg-frm-body form > div:has(> .ap-single-field__form .el-input){grid-column:auto}
/* password and its confirmation come in one box: side by side */
body.pl-aff .ap-main-reg-frm-body form > div:has(> .ap-single-field__form ~ .ap-single-field__form){display:grid;grid-column:1/-1;grid-template-columns:subgrid}
}
@media (min-width:1024px){body.pl-aff #main-content{padding-top:64px!important;padding-bottom:96px!important}}
CSS;
		wp_register_style('pl-head', false, array(), '1.0.0');
		wp_enqueue_style('pl-head');
		wp_add_inline_style('pl-head', $css);
	},
	100
);

/* ------------------------------------------------------------ behaviour */

add_action(
	'wp_footer',
	function () {
		if (!pl_head_applies()) {
			return;
		}
		$js = <<<'JS'
(function () {
	var head = document.querySelector('.pl-head');
	if (!head) return;
	var q = function (s) { return head.querySelector(s); };
	var bar = q('.pl-bar'), menu = q('.pl-menu'), open = q('.pl-open'), find = q('.pl-find'), box = q('.pl-search');

	// the phone menu
	var setMenu = function (on) {
		if (!menu) return;
		menu.classList.toggle('on', on);
		menu.setAttribute('aria-hidden', on ? 'false' : 'true');
		if (on) { menu.removeAttribute('inert'); } else { menu.setAttribute('inert', ''); }
		if (open) open.setAttribute('aria-expanded', on ? 'true' : 'false');
		var target = on ? q('.pl-menu__close') : open;
		if (target) target.focus({ preventScroll: true });
	};
	if (open) open.addEventListener('click', function () { setMenu(!menu.classList.contains('on')); });
	if (menu) {
		q('.pl-menu__close').addEventListener('click', function () { setMenu(false); });
		menu.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) setMenu(false); });
	}

	// the search panel
	var setSearch = function (on) {
		if (!box) return;
		box.hidden = !on;
		find.setAttribute('aria-expanded', on ? 'true' : 'false');
		if (on) box.querySelector('input').focus();
	};
	if (find && box) {
		find.addEventListener('click', function () { setSearch(box.hidden); });
		q('.pl-search__shut').addEventListener('click', function () { setSearch(false); });
		document.addEventListener('pointerdown', function (e) {
			if (!box.hidden && !box.contains(e.target) && !find.contains(e.target)) setSearch(false);
		});
	}
	document.addEventListener('keydown', function (e) {
		if (e.key !== 'Escape') return;
		if (menu && menu.classList.contains('on')) setMenu(false);
		if (box && !box.hidden) { setSearch(false); find.focus(); }
	});

	// the sale code chips
	Array.prototype.forEach.call(head.querySelectorAll('.pl-code'), function (chip) {
		var text = chip.querySelector('.pl-code__text'), live = chip.querySelector('.pl-sr'), code = chip.getAttribute('data-code'), timer = 0;
		var fallback = function () {
			var area = document.createElement('textarea');
			area.value = code; area.setAttribute('readonly', ''); area.style.position = 'fixed'; area.style.opacity = '0';
			document.body.appendChild(area); area.select();
			try { document.execCommand('copy'); } catch (err) {}
			area.remove();
		};
		var done = function () {
			chip.classList.add('is-copied'); text.textContent = 'Copied!'; live.textContent = 'Copied to clipboard';
			chip.setAttribute('aria-label', 'Code ' + code + ' copied');
			clearTimeout(timer);
			timer = setTimeout(function () {
				chip.classList.remove('is-copied'); text.textContent = code; live.textContent = '';
				chip.setAttribute('aria-label', 'Copy discount code ' + code);
			}, 2200);
		};
		chip.addEventListener('click', function () {
			if (navigator.clipboard && window.isSecureContext) {
				navigator.clipboard.writeText(code).then(done, function () { fallback(); done(); });
			} else { fallback(); done(); }
		});
	});

	// the header hides while scrolling down and comes back on the way up, as on the storefront
	if (bar) {
		var last = window.scrollY, frame = 0;
		var update = function () {
			var y = window.scrollY;
			bar.classList.toggle('is-scrolled', y > 20);
			var menuOpen = menu && menu.classList.contains('on'), searchOpen = box && !box.hidden;
			if (y > 420 && y > last + 4 && !menuOpen && !searchOpen) bar.classList.add('is-hidden');
			else if (y < last - 4 || y < 420) bar.classList.remove('is-hidden');
			last = y; frame = 0;
		};
		window.addEventListener('scroll', function () { if (!frame) frame = requestAnimationFrame(update); }, { passive: true });
		bar.addEventListener('focusin', function () { bar.classList.remove('is-hidden'); });
		update();
	}

	// the cart count: asked for in the browser, so a cached page never shows someone else's
	var cart = q('.pl-cart'), count = q('.pl-cart__count');
	var show = function (n) {
		n = parseInt(n, 10) || 0;
		if (count) count.textContent = n;
		if (cart) cart.setAttribute('aria-label', 'Open cart, ' + n + ' items');
	};
	var ask = function () {
		if (!window.fetch) return;
		fetch('/wp-json/wc/store/v1/cart', { credentials: 'same-origin' })
			.then(function (r) { return r.ok ? r.json() : null; })
			.then(function (c) { if (c) show(c.items_count || 0); }, function () {});
	};
	if (/woocommerce_items_in_cart=[1-9]/.test(document.cookie)) ask();
	if (window.jQuery) window.jQuery(document.body).on('updated_checkout added_to_cart removed_from_cart', ask);
})();
JS;
		wp_print_inline_script_tag($js, array('id' => 'pl-head-js'));
	},
	50
);
