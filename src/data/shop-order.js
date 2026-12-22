// The shop's own order: WooCommerce's best sellers, then everything else as it was.
export const bestFirst = (ranked, products) => [...new Set([...ranked, ...products])];
