<?php
/**
 * Plugin Name: Peak Lab Affiliates
 * Description: Affiliates choose their own coupon code and give their Zelle details when they sign up. The code is made the moment they are approved, goes into the approval email and shows on their dashboard, and a payout list says who to pay and how much. Works with AffiliatePress and changes none of its files or saved texts.
 * Version: 1.1.1
 * Requires Plugins: woocommerce
 *
 * AffiliatePress stays the affiliate program: its form, accounts, links, commissions, payouts and emails.
 * Switching this plugin off brings the old form and email back; codes already made keep working.
 *
 * Saved with each affiliate's WordPress user: _pl_aff_code (the code asked for), _pl_aff_coupon (the coupon's id),
 * _pl_aff_zelle_name, _pl_aff_zelle_contact.
 *
 * Everything that may need changing is in WordPress: WooCommerce, Affiliate Program, Settings (option pla_settings).
 */

defined( 'ABSPATH' ) || exit;

const PLA_MAX = 20; // the longest code that still reads well on a phone

/* ------------------------------------------------------------------ settings and small helpers */

function pla_defaults() {
	return array(
		'discount'       => 10,      // percent off for the customer
		'min_length'     => 4,       // letters or numbers in a code
		'zelle_required' => 'yes',   // Zelle details must be given at sign-up
		'combine'        => 'no',    // the code may be used together with other coupons
		'memberships'    => 'no',    // the code also works on memberships
		'signup_limit'   => 5,       // sign-ups from one connection in an hour
	);
}

function pla_setting( $key ) {
	$saved = get_option( 'pla_settings', array() );
	$all   = array_merge( pla_defaults(), is_array( $saved ) ? $saved : array() );
	return $all[ $key ];
}

/** The percentage a customer gets with a new affiliate code. */
function pla_discount() {
	return (float) pla_setting( 'discount' );
}

function pla_zelle_required() {
	return 'yes' === pla_setting( 'zelle_required' );
}

function pla_percent( $n ) {
	return rtrim( rtrim( number_format( (float) $n, 2, '.', '' ), '0' ), '.' );
}

function pla_ready() {
	return isset( $GLOBALS['AffiliatePress'], $GLOBALS['affiliatepress_tbl_ap_affiliates'] ) && class_exists( 'WC_Coupon' );
}

function pla_post( $key ) {
	return isset( $_POST[ $key ] ) && is_scalar( $_POST[ $key ] ) ? trim( sanitize_text_field( wp_unslash( $_POST[ $key ] ) ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
}

function pla_clean_code( $code ) {
	return strtoupper( preg_replace( '/\s+/', '', (string) $code ) );
}

/** An affiliate's row, by affiliate id or by WordPress user id. */
function pla_affiliate( $value, $by = 'ap_affiliates_id' ) {
	global $wpdb, $affiliatepress_tbl_ap_affiliates;
	$column = 'ap_affiliates_user_id' === $by ? $by : 'ap_affiliates_id';
	return $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$affiliatepress_tbl_ap_affiliates} WHERE {$column} = %d ORDER BY ap_affiliates_id DESC LIMIT 1", $value ), ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL
}

function pla_table_exists( $table ) {
	global $wpdb;
	return $table && $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->esc_like( $table ) ) ) === $table;
}

function pla_coupons_table() {
	global $wpdb;
	return $wpdb->prefix . 'affiliatepress_coupons';
}

/** The codes an affiliate can share: those of AffiliatePress's Coupon Code add-on, and the one made here. */
function pla_codes_of( $affiliate ) {
	global $wpdb;
	$codes = array();
	if ( pla_table_exists( pla_coupons_table() ) ) {
		$codes = $wpdb->get_col( $wpdb->prepare( 'SELECT ap_affiliates_coupon_code FROM ' . pla_coupons_table() . ' WHERE ap_affiliates_id = %d AND ap_affiliate_coupon_status = 1 ORDER BY ap_affiliate_coupon_id DESC', $affiliate['ap_affiliates_id'] ) ); // phpcs:ignore WordPress.DB.PreparedSQL
	}
	$own = (int) get_user_meta( (int) $affiliate['ap_affiliates_user_id'], '_pl_aff_coupon', true );
	if ( $own && 'publish' === get_post_status( $own ) ) {
		array_unshift( $codes, get_the_title( $own ) );
	}
	return array_values( array_unique( array_map( 'pla_clean_code', $codes ) ) );
}

/** At most $max tries in $seconds from one address. */
function pla_too_many( $what, $max, $seconds, $count = true ) {
	$ip  = class_exists( 'WC_Geolocation' ) ? WC_Geolocation::get_ip_address() : ( $_SERVER['REMOTE_ADDR'] ?? '' ); // phpcs:ignore
	$key = 'pla_' . $what . '_' . substr( wp_hash( (string) $ip ), 0, 20 );
	$n   = (int) get_transient( $key );
	if ( $n >= $max ) {
		return true;
	}
	if ( $count ) {
		set_transient( $key, $n + 1, $seconds );
	}
	return false;
}

/* ------------------------------------------------------------------ the code: shape and conflicts */

/** Taken by any coupon (live, draft, scheduled or in the bin), a friend's referral code, or another affiliate's request. */
function pla_code_taken( $code, $user_id = 0 ) {
	global $wpdb;
	$code = pla_clean_code( $code );
	if ( $wpdb->get_var( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_type = 'shop_coupon' AND post_status <> 'auto-draft' AND UPPER(post_title) = %s LIMIT 1", $code ) ) ) {
		return true;
	}
	if ( pla_table_exists( pla_coupons_table() ) && $wpdb->get_var( $wpdb->prepare( 'SELECT ap_affiliate_coupon_id FROM ' . pla_coupons_table() . ' WHERE UPPER(ap_affiliates_coupon_code) = %s LIMIT 1', $code ) ) ) { // phpcs:ignore WordPress.DB.PreparedSQL
		return true;
	}
	if ( function_exists( 'plb_referral_codes_table' ) && pla_table_exists( plb_referral_codes_table() ) && $wpdb->get_var( $wpdb->prepare( 'SELECT id FROM ' . plb_referral_codes_table() . ' WHERE UPPER(code) = %s LIMIT 1', $code ) ) ) { // phpcs:ignore WordPress.DB.PreparedSQL
		return true;
	}
	return (bool) $wpdb->get_var( $wpdb->prepare( "SELECT umeta_id FROM {$wpdb->usermeta} WHERE meta_key = '_pl_aff_code' AND meta_value = %s AND user_id <> %d LIMIT 1", $code, $user_id ) );
}

/** A free code close to the one asked for: TYLER10 -> TYLER101. */
function pla_free_code( $code, $user_id = 0 ) {
	$base = substr( pla_clean_code( $code ), 0, PLA_MAX - 2 );
	for ( $i = 1; $i < 100; $i++ ) {
		if ( ! pla_code_taken( $base . $i, $user_id ) ) {
			return $base . $i;
		}
	}
	return $base . wp_rand( 10, 99 );
}

/** What is wrong with a code, for the person choosing it; empty when it can be used. */
function pla_code_problem( $code ) {
	$code = pla_clean_code( $code );
	if ( '' === $code ) {
		return 'Please choose your coupon code.';
	}
	if ( ! preg_match( '/^[A-Z0-9]{' . (int) pla_setting( 'min_length' ) . ',' . PLA_MAX . '}$/', $code ) ) {
		return sprintf( 'Your code needs %d to %d letters or numbers, without spaces or symbols.', (int) pla_setting( 'min_length' ), PLA_MAX );
	}
	if ( preg_match( '/^(ADMIN|COUPON|DISCOUNT|PEAKLAB|PEAKLABPEPTIDES|TRUSTINDEX)\d*$/', $code ) ) {
		return 'That code is not available. Please choose another one.';
	}
	if ( pla_code_taken( $code ) ) {
		return sprintf( 'That code is already taken. %s is free, or choose another one.', pla_free_code( $code ) );
	}
	return '';
}

/* ------------------------------------------------------------------ Zelle details */

/** An email address, or a US phone number as 555-123-4567; empty when it is neither. */
function pla_clean_zelle( $contact ) {
	$contact = trim( (string) $contact );
	if ( is_email( $contact ) ) {
		return strtolower( sanitize_email( $contact ) );
	}
	if ( ! preg_match( '/^[\d\s().+-]+$/', $contact ) ) {
		return '';
	}
	$digits = preg_replace( '/^1(?=\d{10}$)/', '', preg_replace( '/\D/', '', $contact ) );
	return 10 === strlen( $digits ) ? substr( $digits, 0, 3 ) . '-' . substr( $digits, 3, 3 ) . '-' . substr( $digits, 6 ) : '';
}

function pla_zelle_problem( $name, $contact, $required ) {
	if ( ! $required && '' === $name && '' === $contact ) {
		return '';
	}
	if ( strlen( $name ) < 2 ) {
		return 'Please enter the name on your Zelle account.';
	}
	return '' === pla_clean_zelle( $contact ) ? 'Please enter the email or US mobile number of your Zelle account.' : '';
}

function pla_save_zelle( $user_id, $name, $contact ) {
	update_user_meta( $user_id, '_pl_aff_zelle_name', substr( $name, 0, 100 ) );
	update_user_meta( $user_id, '_pl_aff_zelle_contact', pla_clean_zelle( $contact ) );
}

/* ------------------------------------------------------------------ the sign-up form */

function pla_field( $name, $label, $placeholder, $error, $class = '' ) {
	return array(
		'ap_form_field_id'       => 'pl_' . $name,
		'ap_form_field_name'     => $name,
		'ap_form_field_type'     => 'Text',
		'ap_field_required'      => '1',
		'ap_field_label'         => $label,
		'ap_field_placeholder'   => $placeholder,
		'ap_field_error_message' => $error,
		'ap_field_edit'          => '1',
		'ap_show_signup_field'   => '1',
		'ap_show_profile_field'  => '0',
		'ap_field_class'         => $class,
		'ap_field_options'       => null,
		'ap_field_values'        => null,
		'ap_field_position'      => '8',
		'ap_field_is_default'    => '1',
	);
}

add_filter(
	'affiliatepress_affiliate_register_data_fields',
	function ( $data ) {
		if ( ! pla_ready() || empty( $data['affiliate_fields'] ) || ! is_array( $data['affiliate_fields'] ) ) {
			return $data;
		}
		$new  = array(
			pla_field( 'pl_coupon_code', 'Your Coupon Code', 'For example TYLER' . (int) pla_discount(), 'Please choose your coupon code', 'pla-code-field' ),
			pla_field( 'pl_zelle_name', 'Name on Your Zelle Account', 'Enter the name on your Zelle account', 'Please enter the name on your Zelle account' ),
			pla_field( 'pl_zelle_contact', 'Zelle Email or US Mobile Number', 'Where we send your payouts', 'Please enter your Zelle email or mobile number' ),
		);
		if ( ! pla_zelle_required() ) {
			$new[1]['ap_field_required'] = '0';
			$new[2]['ap_field_required'] = '0';
		}
		// The code goes before the big "how will you promote us" box, next to the social link; the Zelle pair goes before the terms.
		$list  = array_values( $data['affiliate_fields'] );
		$place = static function ( $list, $fields, $column, $before ) {
			$at = array_search( $before, array_column( $list, $column ), true );
			array_splice( $list, false === $at ? count( $list ) : $at, 0, $fields );
			return $list;
		};
		$list = $place( $list, array_slice( $new, 1 ), 'ap_form_field_type', 'terms_and_conditions' );
		$list = $place( $list, array_slice( $new, 0, 1 ), 'ap_form_field_name', 'ap_affiliates_promote_us' );
		$data['affiliate_fields'] = $list;
		foreach ( $new as $field ) {
			$name                        = $field['ap_form_field_name'];
			$data['affiliates'][ $name ] = '';
			$data['rules'][ $name ]      = 'pl_coupon_code' === $name || pla_zelle_required() ? array(
				array(
					'required' => true,
					'message'  => $field['ap_field_error_message'],
					'trigger'  => 'blur',
				),
			) : array();
		}
		return $data;
	},
	30
);

/* The code and the Zelle details are checked as soon as the visitor leaves the field; the message stays under it. */
add_filter(
	'affiliatepress_affiliate_registration_dynamic_vue_methods',
	function ( $methods ) {
		if ( ! pla_ready() ) {
			return $methods;
		}
		return $methods . '
                plaCheck(what, value, callback){
                    const seen = window.plaSeen = window.plaSeen || {};
                    const key = what + "|" + value;
                    const tell = function(problem){ problem ? callback(new Error(problem)) : callback(); };
                    if(!value){ return callback(); }
                    if(key in seen){ return tell(seen[key]); }
                    const body = new URLSearchParams({ action: "pla_check", what: what, value: value });
                    fetch(affiliatepress_ajax_obj.ajax_url, { method: "POST", body: body, credentials: "same-origin" })
                        .then(function(r){ return r.json(); })
                        .then(function(r){ if(r && r.success){ seen[key] = r.data.problem; } tell(r && r.success ? r.data.problem : ""); })
                        .catch(function(){ callback(); });
                },
                plaCheckCode(rule, value, callback){ this.plaCheck("code", String(value || "").replace(/\s+/g, "").toUpperCase(), callback); },
                plaCheckZelle(rule, value, callback){ this.plaCheck("zelle", String(value || "").trim(), callback); },
        ';
	},
	30
);

/* The two checks join the form's rules before it opens. Added later, the form would check every field at once and open all red. */
add_filter(
	'affiliatepress_affiliate_registration_dynamic_data_fields',
	function ( $data ) {
		if ( ! pla_ready() || ! is_string( $data ) || false === strpos( $data, 'pl_coupon_code' ) ) {
			return $data;
		}
		return '(function(vm, d){
	                    if(d.rules && d.rules.pl_coupon_code){ d.rules.pl_coupon_code.push({ validator: vm.plaCheckCode, trigger: "blur" }); }
	                    if(d.rules && d.rules.pl_zelle_contact){ d.rules.pl_zelle_contact.push({ validator: vm.plaCheckZelle, trigger: "blur" }); }
	                    return d;
	                })(this, ' . $data . ')';
	},
	99
);

function pla_ajax_check() {
	if ( ! pla_ready() || pla_too_many( 'check', 60, 10 * MINUTE_IN_SECONDS ) ) {
		wp_send_json_error();
	}
	$value = pla_post( 'value' );
	wp_send_json_success( array( 'problem' => 'zelle' === pla_post( 'what' ) ? ( '' === pla_clean_zelle( $value ) ? 'Please enter an email address or a US mobile number.' : '' ) : pla_code_problem( $value ) ) );
}
add_action( 'wp_ajax_pla_check', 'pla_ajax_check' );
add_action( 'wp_ajax_nopriv_pla_check', 'pla_ajax_check' );

/* The real check, on the server, before AffiliatePress creates the account. */
add_filter(
	'affiliatepress_modify_affiliate_register_response',
	function ( $response ) {
		if ( ! pla_ready() || ( is_array( $response ) && 'error' === ( $response['variant'] ?? '' ) ) ) {
			return $response;
		}
		$code    = pla_clean_code( pla_post( 'pl_coupon_code' ) );
		$problem = pla_too_many( 'signup', (int) pla_setting( 'signup_limit' ), HOUR_IN_SECONDS, false ) ? 'Too many sign-ups from your connection. Please try again in an hour.' : '';
		if ( ! $problem ) {
			// Two people asking for the same code at the same moment: the second one waits, then sees that it is taken.
			$GLOBALS['wpdb']->get_var( $GLOBALS['wpdb']->prepare( 'SELECT GET_LOCK(%s, 10)', 'pla_' . md5( DB_NAME . $code ) ) );
			$problem = pla_code_problem( $code );
		}
		if ( ! $problem ) {
			$problem = pla_zelle_problem( pla_post( 'pl_zelle_name' ), pla_post( 'pl_zelle_contact' ), pla_zelle_required() );
		}
		return $problem ? array(
			'variant' => 'error',
			'title'   => 'Error',
			'msg'     => $problem,
			'affiliatepress_affiliates_status' => '',
			'after_register_redirect' => '',
		) : $response;
	},
	20
);

/* The account is made: keep what was asked for. Only for the sign-up form, never for affiliates added in the admin. */
add_action(
	'affiliatepress_after_signup_affiliate',
	function ( $affiliate_id ) {
		if ( ! pla_ready() || ! doing_action( 'wp_ajax_affiliatepress_register_affiliate' ) && ! doing_action( 'wp_ajax_nopriv_affiliatepress_register_affiliate' ) ) {
			return;
		}
		$affiliate = pla_affiliate( $affiliate_id );
		$user_id   = (int) ( $affiliate['ap_affiliates_user_id'] ?? 0 );
		if ( ! $user_id ) {
			return;
		}
		update_user_meta( $user_id, '_pl_aff_code', pla_clean_code( pla_post( 'pl_coupon_code' ) ) );
		if ( '' !== pla_post( 'pl_zelle_contact' ) ) {
			pla_save_zelle( $user_id, pla_post( 'pl_zelle_name' ), pla_post( 'pl_zelle_contact' ) );
		}
		pla_too_many( 'signup', (int) pla_setting( 'signup_limit' ), HOUR_IN_SECONDS );
	},
	5
);

/* ------------------------------------------------------------------ approval: make the coupon */

/** The discount and limits from the settings, put on a coupon. */
function pla_coupon_rules( $coupon ) {
	$coupon->set_discount_type( 'percent' );
	$coupon->set_amount( pla_discount() );
	$coupon->set_individual_use( 'yes' !== pla_setting( 'combine' ) );
	$memberships = get_term_by( 'slug', 'memberships', 'product_cat' );
	if ( $memberships ) {
		$out = array_diff( array_map( 'intval', $coupon->get_excluded_product_categories() ), array( (int) $memberships->term_id ) );
		if ( 'yes' !== pla_setting( 'memberships' ) ) {
			$out[] = (int) $memberships->term_id;
		}
		$coupon->set_excluded_product_categories( array_values( $out ) );
	}
}

/** AffiliatePress's Coupon Code add-on: the same record as when the affiliate is picked on the coupon's own page. */
function pla_link_coupon( $coupon_id, $code, $affiliate_id, $discount ) {
	$addon = $GLOBALS['affiliatepress_coupon'] ?? null;
	if ( is_object( $addon ) && method_exists( $addon, 'affiliatepress_insert_coupon' ) ) {
		$addon->affiliatepress_insert_coupon(
			array(
				'ap_affiliate_coupon_source'         => 'woocommerce',
				'ap_affiliates_id'                   => $affiliate_id,
				'ap_affiliates_coupon_code_id'       => $coupon_id,
				'ap_affiliates_coupon_code'          => $code,
				'ap_affiliate_coupon_discount_type'  => 'percentage',
				'ap_affiliate_coupon_discount_value' => $discount,
				'ap_affiliate_coupon_status'         => 1,
			)
		);
	}
}

/** The coupons this plugin made. Codes made by hand in WooCommerce are never in this list. */
function pla_made_coupons() {
	global $wpdb;
	return $wpdb->get_results( "SELECT m.user_id, p.ID id, p.post_title code FROM {$wpdb->usermeta} m JOIN {$wpdb->posts} p ON p.ID = m.meta_value AND p.post_type = 'shop_coupon' AND p.post_status IN ('publish','draft') WHERE m.meta_key = '_pl_aff_coupon'", ARRAY_A );
}

/** Puts today's settings on the codes that exist already. */
function pla_update_made_coupons() {
	$done = 0;
	foreach ( pla_made_coupons() as $row ) {
		$affiliate = pla_affiliate( (int) $row['user_id'], 'ap_affiliates_user_id' );
		$coupon    = new WC_Coupon( (int) $row['id'] );
		if ( ! $affiliate || ! $coupon->get_id() ) {
			continue;
		}
		pla_coupon_rules( $coupon );
		$coupon->save();
		pla_link_coupon( $coupon->get_id(), pla_clean_code( $row['code'] ), (int) $affiliate['ap_affiliates_id'], pla_discount() );
		$done++;
	}
	return $done;
}

/** Makes the affiliate's coupon, tied to them, so that every order with it earns their commission. */
function pla_make_coupon( $affiliate ) {
	$user_id = (int) $affiliate['ap_affiliates_user_id'];
	$code    = pla_clean_code( get_user_meta( $user_id, '_pl_aff_code', true ) );
	if ( '' === $code ) {
		return 0;
	}
	if ( pla_code_taken( $code, $user_id ) ) { // someone made it by hand while the affiliate waited for approval
		$code = pla_free_code( $code, $user_id );
		update_user_meta( $user_id, '_pl_aff_code', $code );
	}
	$coupon = new WC_Coupon();
	$coupon->set_code( $code );
	pla_coupon_rules( $coupon );
	$coupon->set_description( trim( 'Affiliate code of ' . $affiliate['ap_affiliates_first_name'] . ' ' . $affiliate['ap_affiliates_last_name'] ) . ', chosen at sign-up.' );
	$coupon_id = $coupon->save();
	if ( ! $coupon_id ) {
		return 0;
	}
	update_user_meta( $user_id, '_pl_aff_coupon', $coupon_id );
	update_post_meta( $coupon_id, 'affiliatepress_woo_coupon_affiliate_id', (int) $affiliate['ap_affiliates_id'] );
	pla_link_coupon( $coupon_id, $code, (int) $affiliate['ap_affiliates_id'], pla_discount() );
	return $coupon_id;
}

/* Before AffiliatePress sends its email (priority 10). A blocked affiliate's code stops working; approving them again brings it back. */
add_action(
	'affiliatepress_after_affiliate_status_change',
	function ( $affiliate_id, $status ) {
		$affiliate = pla_ready() ? pla_affiliate( $affiliate_id ) : null;
		if ( ! $affiliate ) {
			return;
		}
		$coupon_id = (int) get_user_meta( (int) $affiliate['ap_affiliates_user_id'], '_pl_aff_coupon', true );
		$state     = $coupon_id ? get_post_status( $coupon_id ) : '';
		if ( 1 === (int) $status ) {
			if ( ! $state ) {
				pla_make_coupon( $affiliate );
			} elseif ( 'draft' === $state ) {
				wp_update_post( array( 'ID' => $coupon_id, 'post_status' => 'publish' ) );
			}
		} elseif ( 'publish' === $state ) {
			wp_update_post( array( 'ID' => $coupon_id, 'post_status' => 'draft' ) );
		}
	},
	5,
	2
);

/* ------------------------------------------------------------------ the approval email */

add_filter(
	'affiliatepress_notification_dynamic_variable',
	function ( $vars, $slug = '', $type = '', $data = array() ) {
		$affiliate = pla_ready() && is_array( $data ) && ! empty( $data['ap_affiliates_id'] ) ? pla_affiliate( (int) $data['ap_affiliates_id'] ) : null;
		if ( ! $affiliate || ! is_array( $vars ) ) {
			return $vars;
		}
		$codes                           = pla_codes_of( $affiliate );
		$coupon                          = $codes ? new WC_Coupon( $codes[0] ) : null;
		$vars['affiliate_coupon_code']   = $codes[0] ?? '';
		$vars['pla_discount_text']       = $coupon && $coupon->get_id() && 'percent' === $coupon->get_discount_type() && $coupon->get_amount() > 0 ? ' (' . pla_percent( $coupon->get_amount() ) . '% off for your customers)' : '';
		$vars['affiliate_dashboard_url'] = (string) get_permalink( (int) $GLOBALS['AffiliatePress']->affiliatepress_get_settings( 'affiliate_account_page_id', 'affiliate_settings' ) );
		$vars['pla_slug']                = $slug;
		return $vars;
	},
	20,
	4
);

/* The saved email still says "Want a coupon code as well? Reply and we'll set one up". Whoever has a code gets the code there instead. */
add_filter(
	'affiliatepress_notification_dynamic_variable_replace',
	function ( $text, $vars ) {
		if ( ! is_array( $vars ) || 'affiliate_account_approved' !== ( $vars['pla_slug'] ?? '' ) || empty( $vars['affiliate_coupon_code'] ) ) {
			return $text;
		}
		if ( false === strpos( $text, '%affiliate_referral_url%' ) || false !== strpos( $text, '%affiliate_coupon_code%' ) ) {
			return $text; // the subject, the admin's copy, or a text that already has its own place for the code
		}
		$block = "<b>Your coupon code:</b>\n%affiliate_coupon_code%%pla_discount_text%\n\n<b>Your dashboard:</b>\n%affiliate_dashboard_url%\n\n";
		$new   = preg_replace( '#<b>\s*Want a coupon code as well\?\s*</b>.*?(?=<hr)#is', $block, $text, 1, $found );
		return $found ? $new : str_replace( '%affiliate_referral_url%', "%affiliate_referral_url%\n\n" . $block, $text );
	},
	5,
	2
);

/* ------------------------------------------------------------------ the dashboard: code, link and Zelle details on top */

/* The dashboard holds one person's own details, and the form is shorter for somebody who is signed in: no page cache may keep either. */
add_action(
	'template_redirect',
	function () {
		$page = get_queried_object();
		if ( ! pla_ready() || ! $page instanceof WP_Post || ! has_shortcode( $page->post_content, 'affiliatepress_affiliate_panel' ) && ! has_shortcode( $page->post_content, 'affiliatepress_affiliate_registration' ) ) {
			return;
		}
		defined( 'DONOTCACHEPAGE' ) || define( 'DONOTCACHEPAGE', true );
		do_action( 'litespeed_control_set_nocache', 'affiliate pages' );
		nocache_headers();
		header( 'X-LiteSpeed-Cache-Control: no-cache' );
	},
	1
);

add_filter(
	'do_shortcode_tag',
	function ( $html, $tag ) {
		if ( ! pla_ready() || ! in_array( $tag, array( 'affiliatepress_affiliate_panel', 'affiliatepress_affiliate_registration' ), true ) ) {
			return $html;
		}
		$css = '<style>.pla-code-field input{text-transform:uppercase}.pla-code-field input::placeholder{text-transform:none}'
			. '.pla-card{max-width:1200px;margin:0 auto 24px;padding:24px;border:1px solid rgba(10,16,36,.1);border-radius:20px;background:#fff;color:#0a1024;font-family:inherit;box-sizing:border-box}'
			. '.pla-card *{box-sizing:border-box}.pla-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}'
			. '.pla-box{border-radius:14px;background:#f3f7fc;padding:16px;min-width:0}.pla-box small{display:block;font-size:13px;color:#545c72;margin-bottom:6px}'
			. '.pla-row{display:flex;gap:10px;align-items:center;justify-content:space-between}.pla-row b{min-width:0;overflow-wrap:anywhere;font-size:17px;line-height:1.35}.pla-link b{font-size:14px;font-weight:600}'
			. '.pla-card button{flex:none;border:0;border-radius:999px;background:#005cc2;color:#fff;font:600 14px/1 inherit;font-family:inherit;padding:11px 18px;cursor:pointer}.pla-card button:hover{background:#0a1024}.pla-card button:focus-visible{outline:3px solid #7cc4ff;outline-offset:2px}'
			. '.pla-card p{margin:10px 0 0;font-size:14px;color:#545c72}.pla-card form{display:none;gap:10px;margin-top:12px}.pla-card form.on{display:grid}.pla-card label{font-size:13px;font-weight:600;display:grid;gap:6px}'
			. '.pla-card input{width:100%;height:46px;border:1px solid rgba(10,16,36,.18);border-radius:12px;padding:0 14px;font-size:16px;background:#fff;color:#0a1024}.pla-card .pla-msg{color:#b42318;margin:0}.pla-card .pla-msg.ok{color:#157351}</style>';
		if ( 'affiliatepress_affiliate_registration' === $tag ) {
			return $css . $html;
		}
		$affiliate = is_user_logged_in() ? pla_affiliate( get_current_user_id(), 'ap_affiliates_user_id' ) : null;
		if ( ! $affiliate || 1 !== (int) $affiliate['ap_affiliates_status'] ) {
			return $html;
		}
		$user_id = get_current_user_id();
		$codes   = pla_codes_of( $affiliate );
		$link    = $GLOBALS['AffiliatePress']->affiliatepress_get_affiliate_common_link( (int) $affiliate['ap_affiliates_id'] );
		$name    = (string) get_user_meta( $user_id, '_pl_aff_zelle_name', true );
		$contact = (string) get_user_meta( $user_id, '_pl_aff_zelle_contact', true );
		ob_start();
		?>
<div class="pla-card" id="pla-card"><div class="pla-grid">
	<?php if ( $codes ) : ?>
	<div class="pla-box"><small><?php echo count( $codes ) > 1 ? 'Your coupon codes' : 'Your coupon code'; ?></small>
		<?php foreach ( array_slice( $codes, 0, 3 ) as $code ) : ?>
		<div class="pla-row"><b><?php echo esc_html( $code ); ?></b><button type="button" data-pla-copy="<?php echo esc_attr( $code ); ?>" aria-label="Copy code <?php echo esc_attr( $code ); ?>">Copy</button></div>
		<?php endforeach; ?></div>
	<?php endif; ?>
	<div class="pla-box pla-link"><small>Your affiliate link</small><div class="pla-row"><b><?php echo esc_html( $link ); ?></b><button type="button" data-pla-copy="<?php echo esc_attr( $link ); ?>" aria-label="Copy your affiliate link">Copy</button></div></div>
	<div class="pla-box"><small>Zelle payouts go to</small>
		<div class="pla-row"><b id="pla-zelle"><?php echo $contact ? esc_html( $name . ', ' . $contact ) : 'Not added yet'; ?></b><button type="button" id="pla-edit" aria-expanded="false" aria-controls="pla-form"><?php echo $contact ? 'Change' : 'Add'; ?></button></div>
		<form id="pla-form"><label>Name on your Zelle account<input name="name" autocomplete="name" value="<?php echo esc_attr( $name ); ?>" required></label><label>Zelle email or US mobile number<input name="contact" value="<?php echo esc_attr( $contact ); ?>" required></label><p class="pla-msg" role="status"></p><button type="submit">Save</button></form></div>
</div></div>
<script>(function(){var c=document.getElementById("pla-card");if(!c)return;
c.addEventListener("click",function(e){var b=e.target.closest("[data-pla-copy]");if(!b)return;var t=b.getAttribute("data-pla-copy"),done=function(){b.textContent="Copied";setTimeout(function(){b.textContent="Copy"},1600)},old=function(){var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();document.execCommand("copy");a.remove();done()};navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t).then(done,old):old()});
var f=document.getElementById("pla-form"),ed=document.getElementById("pla-edit"),m=f.querySelector(".pla-msg");
ed.addEventListener("click",function(){var on=f.classList.toggle("on");ed.setAttribute("aria-expanded",on);if(on)f.elements.name.focus()});
f.addEventListener("submit",function(e){e.preventDefault();m.className="pla-msg";m.textContent="";var s=f.querySelector("button");s.disabled=true;fetch(<?php echo wp_json_encode( admin_url( 'admin-ajax.php' ) ); ?>,{method:"POST",credentials:"same-origin",body:new URLSearchParams({action:"pla_zelle",_wpnonce:<?php echo wp_json_encode( wp_create_nonce( 'pla_zelle' ) ); ?>,name:f.elements.name.value,contact:f.elements.contact.value})}).then(function(r){return r.json()}).then(function(r){if(!r.success){m.textContent=(r.data&&r.data.problem)||"Please reload the page and try again.";return}document.getElementById("pla-zelle").textContent=r.data.shown;ed.textContent="Change";m.className="pla-msg ok";m.textContent="Saved.";setTimeout(function(){f.classList.remove("on");ed.setAttribute("aria-expanded",false);m.textContent=""},1200)}).catch(function(){m.textContent="That did not save. Please try again."}).finally(function(){s.disabled=false})});
})();</script>
		<?php
		return $css . ob_get_clean() . $html;
	},
	10,
	2
);

add_action(
	'wp_ajax_pla_zelle',
	function () {
		if ( ! pla_ready() || ! wp_verify_nonce( pla_post( '_wpnonce' ), 'pla_zelle' ) || ! pla_affiliate( get_current_user_id(), 'ap_affiliates_user_id' ) ) {
			wp_send_json_error( array( 'problem' => 'Please reload the page and try again.' ) );
		}
		$problem = pla_zelle_problem( pla_post( 'name' ), pla_post( 'contact' ), true );
		if ( $problem ) {
			wp_send_json_error( array( 'problem' => $problem ) );
		}
		pla_save_zelle( get_current_user_id(), pla_post( 'name' ), pla_post( 'contact' ) );
		wp_send_json_success( array( 'shown' => pla_post( 'name' ) . ', ' . pla_clean_zelle( pla_post( 'contact' ) ) ) );
	}
);

/* ------------------------------------------------------------------ for the shop: who to pay and how much */

/**
 * Every affiliate who is owed something: the commissions that are approved and not paid.
 * A commission stays "approved" while it sits in an unpaid payout, so payouts are never added on top (that would count it twice).
 */
function pla_owed() {
	global $wpdb;
	$p    = $wpdb->prefix . 'affiliatepress_';
	$rows = $wpdb->get_results(
		"SELECT a.ap_affiliates_id id, a.ap_affiliates_user_id user_id, a.ap_affiliates_first_name first_name, a.ap_affiliates_last_name last_name, a.ap_affiliates_user_email email,
			COUNT(*) orders, SUM(c.ap_commission_amount) total,
			SUM(CASE WHEN EXISTS (SELECT 1 FROM {$p}payment_commission pc JOIN {$p}payments y ON y.ap_payment_id = pc.ap_payment_id WHERE pc.ap_commission_id = c.ap_commission_id AND y.ap_payment_status = 1) THEN c.ap_commission_amount ELSE 0 END) waiting
		FROM {$p}commissions c JOIN {$p}affiliates a ON a.ap_affiliates_id = c.ap_affiliates_id
		WHERE c.ap_commission_status = 1 GROUP BY a.ap_affiliates_id HAVING total > 0 ORDER BY total DESC",
		ARRAY_A
	); // phpcs:ignore WordPress.DB.PreparedSQL
	foreach ( (array) $rows as $i => $row ) {
		$rows[ $i ]['total']   = round( (float) $row['total'], 2 );
		$rows[ $i ]['zelle']   = (string) get_user_meta( (int) $row['user_id'], '_pl_aff_zelle_name', true );
		$rows[ $i ]['contact'] = (string) get_user_meta( (int) $row['user_id'], '_pl_aff_zelle_contact', true );
	}
	return (array) $rows;
}

add_action(
	'admin_menu',
	function () {
		if ( pla_ready() ) {
			add_submenu_page( 'woocommerce', 'Affiliate Program', 'Affiliate Program', 'manage_woocommerce', 'pl-affiliate-payouts', 'pla_admin_page' );
		}
	},
	99
);

function pla_admin_url( $tab = '', $more = array() ) {
	return add_query_arg( array_filter( array( 'page' => 'pl-affiliate-payouts', 'tab' => $tab ) ) + $more, admin_url( 'admin.php' ) );
}

function pla_admin_page() {
	$settings = isset( $_GET['tab'] ) && 'settings' === $_GET['tab']; // phpcs:ignore WordPress.Security.NonceVerification
	echo '<div class="wrap"><h1>Affiliate Program</h1><nav class="nav-tab-wrapper" style="margin-bottom:16px">';
	echo '<a class="nav-tab' . ( $settings ? '' : ' nav-tab-active' ) . '" href="' . esc_url( pla_admin_url() ) . '">Zelle payouts</a>';
	echo '<a class="nav-tab' . ( $settings ? ' nav-tab-active' : '' ) . '" href="' . esc_url( pla_admin_url( 'settings' ) ) . '">Settings</a></nav>';
	$settings ? pla_settings_page() : pla_payout_page();
	echo '</div>';
}

function pla_auto_approval() {
	return 'true' === (string) $GLOBALS['AffiliatePress']->affiliatepress_get_settings( 'affiliate_default_status', 'affiliate_settings' );
}

function pla_settings_page() {
	$row   = static function ( $label, $field, $help ) {
		echo '<tr><th scope="row">' . esc_html( $label ) . '</th><td>' . $field . '<p class="description">' . esc_html( $help ) . '</p></td></tr>'; // phpcs:ignore WordPress.Security.EscapeOutput -- built below from escaped parts
	};
	$tick  = static function ( $name, $on, $text ) {
		return '<label><input type="checkbox" name="' . esc_attr( $name ) . '" value="yes"' . checked( $on, true, false ) . '> ' . esc_html( $text ) . '</label>';
	};
	$num   = static function ( $name, $min, $max, $step, $after ) {
		return '<label><input type="number" class="small-text" required name="' . esc_attr( $name ) . '" min="' . $min . '" max="' . $max . '" step="' . $step . '" value="' . esc_attr( pla_percent( pla_setting( $name ) ) ) . '"> ' . esc_html( $after ) . '</label>';
	};
	$note  = get_transient( 'pla_note_' . get_current_user_id() );
	$count = count( pla_made_coupons() );
	if ( $note ) {
		delete_transient( 'pla_note_' . get_current_user_id() );
		echo '<div class="notice notice-' . ( 'error' === $note[0] ? 'error' : 'success' ) . '"><p>' . esc_html( $note[1] ) . '</p></div>';
	}
	echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="pla_save">';
	wp_nonce_field( 'pla_save' );
	echo '<h2>Coupon codes</h2><table class="form-table" role="presentation">';
	$row( 'Customer discount', $num( 'discount', 1, 50, '0.5', '% off' ), 'What a customer saves with an affiliate code. From 1 to 50.' );
	$row( 'Other coupons', $tick( 'combine', 'yes' === pla_setting( 'combine' ), 'Allow the code together with other coupons' ), 'Off: a customer can use the affiliate code or another code, not both. Best left off: AffiliatePress looks only at the last code on an order, so with two codes the affiliate can lose the commission.' );
	$row( 'Memberships', $tick( 'memberships', 'yes' === pla_setting( 'memberships' ), 'The code also works on memberships' ), 'Off: memberships stay at full price.' );
	$row( 'Existing codes', $tick( 'existing', false, 'Also change the codes that exist already (' . $count . ')' ), 'Leave this off to use the settings above for new affiliates only. Codes made by hand in WooCommerce are never changed here.' );
	echo '</table><h2>Sign-up</h2><table class="form-table" role="presentation">';
	$row( 'Approval', $tick( 'auto', pla_auto_approval(), 'Approve new affiliates automatically' ), 'Off: you approve each one in AffiliatePress, and the code is made at that moment. This is AffiliatePress\'s own setting.' );
	$row( 'Zelle details', $tick( 'zelle_required', pla_zelle_required(), 'Required on the sign-up form' ), 'Off: affiliates can add them later on their dashboard.' );
	$row( 'Shortest code', $num( 'min_length', 3, 10, '1', 'letters or numbers' ), 'From 3 to 10. The longest is ' . PLA_MAX . '.' );
	$row( 'Sign-up limit', $num( 'signup_limit', 1, 100, '1', 'per hour from one connection' ), 'Stops somebody from creating many accounts at once.' );
	echo '</table><p>The commission an affiliate earns is set in AffiliatePress, Settings, Commissions.</p>';
	submit_button( 'Save settings' );
	echo '</form>';
}

add_action(
	'admin_post_pla_save',
	function () {
		if ( ! current_user_can( 'manage_woocommerce' ) || ! pla_ready() ) {
			wp_die( 'Not allowed.', 403 );
		}
		check_admin_referer( 'pla_save' );
		$note = static function ( $kind, $text ) {
			set_transient( 'pla_note_' . get_current_user_id(), array( $kind, $text ), MINUTE_IN_SECONDS );
			wp_safe_redirect( pla_admin_url( 'settings' ) );
			exit;
		};
		foreach ( array( 'discount' => array( 'The discount', 1, 50 ), 'min_length' => array( 'The shortest code', 3, 10 ), 'signup_limit' => array( 'The sign-up limit', 1, 100 ) ) as $key => $rule ) {
			$value = pla_post( $key );
			if ( ! is_numeric( $value ) || $value < $rule[1] || $value > $rule[2] ) {
				$note( 'error', sprintf( 'Nothing was saved. %s must be a number from %d to %d.', $rule[0], $rule[1], $rule[2] ) );
			}
			$new[ $key ] = 'discount' === $key ? round( (float) $value, 2 ) : (int) $value;
		}
		foreach ( array( 'zelle_required', 'combine', 'memberships' ) as $key ) {
			$new[ $key ] = 'yes' === pla_post( $key ) ? 'yes' : 'no';
		}
		update_option( 'pla_settings', $new );
		if ( ( 'yes' === pla_post( 'auto' ) ) !== pla_auto_approval() ) {
			$GLOBALS['AffiliatePress']->affiliatepress_update_settings( 'affiliate_default_status', 'affiliate_settings', 'yes' === pla_post( 'auto' ) ? 'true' : 'false' );
			if ( method_exists( $GLOBALS['AffiliatePress'], 'affiliatepress_update_all_auto_load_settings' ) ) {
				$GLOBALS['AffiliatePress']->affiliatepress_update_all_auto_load_settings();
			}
		}
		$changed = 'yes' === pla_post( 'existing' ) ? pla_update_made_coupons() : null;
		$note( 'success', 'Settings saved.' . ( null === $changed ? ' They apply to new affiliate codes.' : ' ' . $changed . ' existing affiliate codes changed too.' ) );
	}
);

function pla_payout_page() {
	$rows  = pla_owed();
	$money = static function ( $n ) {
		return '$' . number_format( (float) $n, 2 );
	};
	echo '<p>Who to pay and how much. Send each payment from your bank\'s Zelle, then mark it as paid in <a href="' . esc_url( admin_url( 'admin.php?page=affiliatepress_payout' ) ) . '">AffiliatePress, Payouts</a> so the affiliate gets the "Commission Paid" email and the amount leaves this list.</p>';
	if ( ! $rows ) {
		echo '<p><b>Nobody is owed anything right now.</b></p>';
		return;
	}
	echo '<p><a class="button button-primary" href="' . esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=pla_csv' ), 'pla_csv' ) ) . '">Download the list (CSV)</a></p>';
	echo '<table class="widefat striped"><thead><tr><th>Affiliate</th><th>Name on Zelle</th><th>Zelle email or mobile</th><th>Approved orders</th><th>Already in a payout</th><th>To pay</th></tr></thead><tbody>';
	foreach ( $rows as $r ) {
		echo '<tr><td><b>' . esc_html( $r['first_name'] . ' ' . $r['last_name'] ) . '</b><br>' . esc_html( $r['email'] ) . '</td><td>' . esc_html( $r['zelle'] ) . '</td><td>' . ( $r['contact'] ? esc_html( $r['contact'] ) : '<span style="color:#b32d2e">Not added yet</span>' ) . '</td><td>' . esc_html( $r['orders'] ) . '</td><td>' . esc_html( $money( $r['waiting'] ) ) . '</td><td><b>' . esc_html( $money( $r['total'] ) ) . '</b></td></tr>';
	}
	echo '</tbody><tfoot><tr><th colspan="5">Total</th><th>' . esc_html( $money( array_sum( array_column( $rows, 'total' ) ) ) ) . '</th></tr></tfoot></table>';
}

add_action(
	'admin_post_pla_csv',
	function () {
		if ( ! current_user_can( 'manage_woocommerce' ) || ! pla_ready() ) {
			wp_die( 'Not allowed.', 403 );
		}
		check_admin_referer( 'pla_csv' );
		nocache_headers();
		header( 'Content-Type: text/csv; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename="affiliate-zelle-payouts-' . gmdate( 'Y-m-d' ) . '.csv"' );
		$safe = static function ( $v ) { // a name such as =HYPERLINK(...) must stay text in a spreadsheet
			return preg_match( '/^[=+\-@\t\r]/', (string) $v ) ? "'" . $v : $v;
		};
		$out = fopen( 'php://output', 'w' );
		fputcsv( $out, array( 'Affiliate ID', 'Affiliate', 'Email', 'Name on Zelle', 'Zelle email or mobile', 'Amount USD' ), ',', '"', '' );
		foreach ( pla_owed() as $r ) {
			fputcsv( $out, array_map( $safe, array( $r['id'], $r['first_name'] . ' ' . $r['last_name'], $r['email'], $r['zelle'], $r['contact'], number_format( $r['total'], 2, '.', '' ) ) ), ',', '"', '' );
		}
		exit;
	}
);

/* AffiliatePress's own payout export gets the Zelle details too. */
add_filter(
	'affiliatepress_export_payout_extra_details',
	function ( $columns ) {
		return is_array( $columns ) ? $columns + array( 'pl_zelle_name' => 'Name on Zelle', 'pl_zelle_contact' => 'Zelle email or mobile' ) : $columns;
	},
	20
);
add_filter(
	'affiliatepress_export_payout_other_data_add',
	function ( $row, $payment = array() ) {
		$affiliate = pla_ready() && ! empty( $payment['ap_affiliates_id'] ) ? pla_affiliate( (int) $payment['ap_affiliates_id'] ) : null;
		$user_id   = (int) ( $affiliate['ap_affiliates_user_id'] ?? 0 );
		$row['pl_zelle_name']    = $user_id ? (string) get_user_meta( $user_id, '_pl_aff_zelle_name', true ) : '';
		$row['pl_zelle_contact'] = $user_id ? (string) get_user_meta( $user_id, '_pl_aff_zelle_contact', true ) : '';
		return $row;
	},
	20,
	2
);
