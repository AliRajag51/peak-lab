/*
 * Can this size be bought? WooCommerce refuses a sold-out one, and a size that is not priced yet (entered at $0, for
 * example one still to come) must never look like it is free.
 */
export const canBuy = (size) => size?.inStock !== false && size?.price > 0;
export const hasPrice = (size) => size?.price > 0;
