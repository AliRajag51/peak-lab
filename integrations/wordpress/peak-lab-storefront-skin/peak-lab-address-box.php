<?php
/**
 * Peak Lab: a typed street address counts, not only one picked from Google's list (client, 28 Dec 2026, order 67913).
 *
 * The plugin "Google Auto-fill Address on Checkout" hides WooCommerce's street field and shows Google's search box in its
 * place. It fills the hidden field only when the customer picks a suggestion, and our own style hid that list. So a
 * customer who typed theirs saw it in the box and still got "Street address is a required field."; and a change typed
 * after picking a suggestion was lost. This copies what is typed to the hidden field. The plugin itself is not changed.
 */

defined('ABSPATH') || exit;

add_action(
	'wp_footer',
	function () {
		if (!function_exists('is_checkout') || !is_checkout() || is_order_received_page()) {
			return;
		}
		?>
		<script id="pl-address-box">
		(function () {
			var used = new WeakMap(); // Google's box => 'typed' or 'picked', nothing while the customer has not used it
			function box(e) {
				var t = e.target;
				return t && t.matches && t.matches('.fmeaacoc-place-autocomplete') ? t : null;
			}
			function copy(el) {
				var wrap = el.closest('.woocommerce-input-wrapper') || el.parentNode.parentNode;
				var field = wrap && wrap.querySelector('input.fmeaacoc-native-address-hidden');
				if (!field || typeof el.value !== 'string' || !used.get(el)) { return null; }
				var text = el.value.trim();
				// after a pick the plugin writes the field itself; only an emptied box counts (its clear button tells nobody)
				if (used.get(el) === 'picked' && text) { return null; }
				if (field.value !== text) { field.value = text; }
				return field;
			}
			function tell(field) { // WooCommerce checks the field again and refreshes the shipping prices
				if (window.jQuery && field.plTold !== field.value) {
					field.plTold = field.value;
					window.jQuery(field).trigger('change');
				}
			}
			document.addEventListener('input', function (e) {
				var el = box(e);
				if (el) { used.set(el, 'typed'); copy(el); }
			}, true);
			document.addEventListener('focusout', function (e) {
				var el = box(e), field = el && copy(el);
				if (field) { tell(field); }
			}, true);
			// a picked suggestion: the plugin fills every field itself
			document.addEventListener('gmp-select', function (e) {
				var el = box(e);
				if (!el) { return; }
				used.set(el, 'picked');
				if (!window.jQuery) { return; }
				// it fills them silently, then refreshes the order: take away the errors those fields had
				window.jQuery(document.body).off('.plbox').one('update_checkout.plbox updated_checkout.plbox', function () {
					setTimeout(function () {
						window.jQuery(el).closest('form').find('.address-field.woocommerce-invalid').find('input, select')
							.filter(function () { return this.value; }).trigger('validate');
					}, 0);
				});
			}, true);
			// the last word before the order is sent
			document.addEventListener('click', function (e) {
				if (e.target.closest && e.target.closest('#place_order')) {
					document.querySelectorAll('.fmeaacoc-place-autocomplete').forEach(copy);
				}
			}, true);
		})();
		</script>
		<?php
	},
	50
);
