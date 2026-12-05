import React, { useEffect, useRef, useState } from "react";
import { Copy, Check, Zap } from "lucide-react";

const CODE = "CYBER5378";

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
      {/* Desktop: everything on one centred line */}
      <div className="wrap hidden h-full items-center justify-center gap-5 lg:flex">
        <SaleText />
        <span className="text-[13px] font-semibold text-white/80">Use code</span>
        <CodeButton />
      </div>

      {/* Mobile and tablet: sale text scrolls, the code stays put on the right */}
      <div className="flex h-full items-center lg:hidden">
        <div className="sale-marquee min-w-0 flex-1 overflow-hidden">
          <div className="announcement-track flex w-max">
            <div className="flex shrink-0 items-center pr-10">
              <SaleText />
            </div>
            <div aria-hidden="true" className="flex shrink-0 items-center pr-10">
              <SaleText />
            </div>
          </div>
        </div>
        <div className="shrink-0 pl-2 pr-3">
          <CodeButton compact />
        </div>
      </div>
    </aside>
  );
}
