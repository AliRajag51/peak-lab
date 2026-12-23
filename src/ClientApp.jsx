"use client";

// Former src/main.jsx entry, now mounted by src/app/Storefront.jsx.
import { useEffect } from "react";
import { replayEarlyClicks } from "./lib/first-paint";
import { SiteProvider } from "./SiteContext";
import App from "./App";

export default function ClientApp() {
  // Runs after every effect below it: the page is live from here on.
  useEffect(replayEarlyClicks, []);
  return (
    <SiteProvider>
      <App />
    </SiteProvider>
  );
}
