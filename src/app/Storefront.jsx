"use client";

import dynamic from "next/dynamic";
import { setCatalog } from "@/data/products";

// The current UI reads `window`/`location` while rendering, so it runs in the
// browser only. It is imported lazily so that the catalogue is installed
// (setCatalog, below) before any of its modules evaluate.
const ClientApp = dynamic(() => import("../ClientApp"), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-[#f7f8fb]" aria-busy="true" />,
});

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

export default function Storefront({ catalog }) {
  if (!catalog?.products?.length) return <StoreNotConnected />;
  setCatalog(catalog);
  return <ClientApp />;
}
