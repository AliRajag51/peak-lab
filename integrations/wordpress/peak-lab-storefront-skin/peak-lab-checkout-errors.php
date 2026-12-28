<?php
/**
 * Peak Lab: checkout errors stand below their own field, not in a red box at the top (28 Dec 2026).
 *
 * WooCommerce shows every error twice: in a list at the top and below the field. This takes the ones that belong to a
 * visible field out of the list and moves the page to the first of them. The research use and research purpose messages
 * come without a field name, so they are matched by their words. An error without a field (payment refused, item sold
 * out, no shipping method) stays at the top: it has no other place, and hiding it would leave the customer without a reason.
 */

defined('ABSPATH') || exit;

add_action(
	'wp_footer',
	function () {
		if (!function_exists('is_checkout') || !is_checkout() || is_order_received_page()) {
			return;
		}
		?>
		<style>
		.nvm-skin form.checkout .form-row.woocommerce-invalid .fmeaacoc-place-autocomplete{border-color:#dc2626!important}
		.nvm-skin form.checkout #payment .form-row .checkout-inline-error-message{clear:both;margin:6px 0 12px;color:#dc2626;font-size:13px;line-height:1.35}
		</style>
		<script id="pl-checkout-errors">
		(function () {
			var start = function () {
				var $ = window.jQuery, placed = [];
				if (!$) { return; }
				function fieldOf(li) {
					var id = li.getAttribute('data-id'), text = li.textContent;
					if (!id && /research purpose/i.test(text)) { id = 'sp_research_purpose'; }
					if (!id && /research use/i.test(text)) { id = 'sp_ruo_confirm'; }
					return id ? document.getElementById(id) : null;
				}
				function show(item) { // below the field, unless WooCommerce already put it there
					var field = document.getElementById(item.id), row = field && field.closest('.form-row');
					if (!row) { return; }
					row.classList.add('woocommerce-invalid'); // red also when only the server refused it, like a wrong ZIP code
					if (row.querySelector('.checkout-inline-error-message')) { return; }
					var p = document.createElement('p');
					p.id = item.id + '_description';
					p.className = 'checkout-inline-error-message';
					p.textContent = item.text;
					row.appendChild(p);
					field.setAttribute('aria-describedby', p.id);
					field.setAttribute('aria-invalid', 'true');
				}
				$(document.body).on('checkout_error', function () {
					var first = null, left = 0;
					placed = [];
					document.querySelectorAll('.woocommerce-NoticeGroup-checkout').forEach(function (group) {
						var items = group.querySelectorAll('.woocommerce-error li');
						items.forEach(function (li) {
							var field = fieldOf(li), row = field && field.closest('.form-row');
							if (!row || !row.getClientRects().length) { left++; return; }
							placed.push({ id: field.id, text: li.textContent.trim() });
							if (!first || row.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING) { first = row; }
							li.remove();
						});
						if (!items.length) { left++; } // a message that is not a list
						else if (!group.querySelector('.woocommerce-error li')) { group.remove(); }
					});
					setTimeout(function () { placed.forEach(show); }, 0); // WooCommerce writes its own right after this event
					if (!first || left) { return; } // something is still at the top: the page goes there, as before
					$('html, body').stop(true).animate({ scrollTop: Math.max(0, $(first).offset().top - 150) }, 400);
					var input = first.querySelector('input:not([type=hidden]), select');
					if (input && input.offsetWidth > 1) { input.focus({ preventScroll: true }); }
				});
				// the payment part is drawn again after every change: keep the messages in it until they are answered
				$(document.body).on('updated_checkout', function () {
					placed.forEach(function (item) {
						var field = document.getElementById(item.id);
						if (field && field.closest('#payment') && (field.type === 'checkbox' ? !field.checked : !field.value)) { show(item); }
					});
				});
			};
			if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
		})();
		</script>
		<?php
	},
	99
);
