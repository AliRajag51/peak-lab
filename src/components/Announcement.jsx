import React, { useEffect, useRef, useState } from "react";
import { Copy, Check, Zap } from "lucide-react";

import { PROMO, rememberCopied } from "../data/promos";

const CODE = PROMO.code;

/* Copy-to-clipboard code chip. Falls back to a hidden textarea when the
   async clipboard API is unavailable (older browsers, non-secure contexts). */
function CodeButton({ compact = false }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CODE);
    } catch {
      const area = document.createElement("textarea");
      area.value = CODE;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
      } catch {
        // Nothing else to try; the code is still visible to type.
      }
      area.remove();
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2200);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={`sale-code${copied ? " is-copied" : ""}${compact ? " is-compact" : ""}`}
      aria-label={copied ? `Code ${CODE} copied` : `Copy discount code ${CODE}`}
    >
      <span className="sale-code-text">{copied ? "Copied!" : CODE}</span>
      <span className="sale-code-icon" aria-hidden="true">
        {copied ? <Check size={14} strokeWidth={3} /> : <Copy size={14} strokeWidth={2.4} />}
      </span>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </button>
  );
}

function SaleText() {
  return (
    <span className="sale-text">
      <span className="sale-tag">
        <Zap size={13} strokeWidth={2.6} fill="currentColor" aria-hidden="true" />
        Cyber Monday
      </span>
      <span>
        Up to <strong>30% off</strong> sitewide, plus an extra{" "}
        <strong>$53.78 off</strong> orders $180+
      </span>
    </span>
  );
}

export default function Announcement() {
  return (
    <aside aria-label="Cyber Monday sale" className="sale-bar ann">
      {/* Tablet and desktop: everything on one centred line */}
      <div className="wrap hidden h-full items-center justify-center gap-4 md:flex lg:gap-5">
        <SaleText />
        <span className="hidden text-[13px] font-semibold text-white/80 lg:inline">Use code</span>
        <CodeButton />
      </div>

      {/* Phone: two compact static lines, nothing scrolls */}
      <div className="sale-mobile md:hidden">
        <p className="sale-mobile-line">
          <span className="sale-tag">
            <Zap size={11} strokeWidth={2.6} fill="currentColor" aria-hidden="true" />
            Cyber Monday
          </span>
          <span>
            Up to <strong>30% off</strong> sitewide
          </span>
        </p>
        <p className="sale-mobile-line">
          <span>
            + extra <strong>$53.78 off</strong> orders $180+
          </span>
          <CodeButton compact />
        </p>
      </div>
    </aside>
  );
}
