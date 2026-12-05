import React from "react";
import { createRoot } from "react-dom/client";
import { SiteProvider } from "./SiteContext";
import App from "./App";
import "./styles.css";
document.documentElement.classList.add("js");
createRoot(document.getElementById("root")).render(
  <SiteProvider>
    <App />
  </SiteProvider>
);
