import { products } from "./products";
import { searchList } from "./search-core.js";

// The rules are in search-core.js (no imports, so the tests can load them).
export { searchScore, matchesQuery } from "./search-core.js";

/** The products that answer a search, best first. */
export const searchProducts = (query, list = products) => searchList(query, list);
