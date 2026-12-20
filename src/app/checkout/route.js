/*
 * Public checkout entry point. Not a page: customers who open /checkout are
 * handed off to the native WooCommerce checkout (see /api/checkout).
 */
export { GET } from "@/app/api/checkout/route";
