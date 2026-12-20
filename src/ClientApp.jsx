"use client";

// Former src/main.jsx entry, now mounted by src/app/Storefront.jsx.
import { SiteProvider } from "./SiteContext";
import App from "./App";

document.documentElement.classList.add("js");

export default function ClientApp() {
  return (
    <SiteProvider>
      <App />
    </SiteProvider>
  );
}
