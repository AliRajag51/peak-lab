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

export default function Storefront({ catalog }) {
  setCatalog(catalog);
  return <ClientApp />;
}
