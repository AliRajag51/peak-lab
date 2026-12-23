"use client";

import { setCatalog } from "@/data/products";
import { Place } from "../router";
import ClientApp from "../ClientApp";

/*
 * Rendered on the server for every request (crawlers read the whole page in the HTML),
 * then taken over in the browser. So nothing below may read `window`, `location`,
 * storage or the clock while rendering: use Place, useSearch() and useHydrated()
 * (src/router.js), or an effect. Nor may a file work out a value from the catalogue
 * when it loads: the catalogue is installed by setCatalog(), below, once per page.
 */

/*
 * Without a live catalogue (WOOCOMMERCE_URL / NVM_BRIDGE_KEY missing, or
 * WordPress unreachable) nothing is shown that could look like store data:
 * no products, no prices, no local images.
 */
function StoreNotConnected() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
        fontFamily: "system-ui, sans-serif",
        color: "#0b1b33",
        background: "#f7f8fb",
      }}
    >
      <div style={{ maxWidth: "32rem", textAlign: "center" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, margin: 0 }}>Store not connected</h1>
        <p style={{ marginTop: "0.75rem", lineHeight: 1.6, color: "#4a5a72" }}>
          The storefront cannot reach the store right now, so no products or prices are shown.
          Please try again shortly.
        </p>
      </div>
    </main>
  );
}

export default function Storefront({ catalog, place }) {
  if (!catalog?.products?.length) return <StoreNotConnected />;
  setCatalog(catalog);
  return (
    <Place.Provider value={place}>
      <ClientApp />
    </Place.Provider>
  );
}
