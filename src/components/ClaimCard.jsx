import React from "react";
import { ArrowRight } from "lucide-react";

const ROUTE = "M30 96 C 92 24, 160 128, 226 76 S 330 34, 392 62";

/*
 * The claim button in the footer: a parcel travels its route and the shield at the end takes it in.
 * Administrators only for now (owner, 24 Dec 2026); /shipping-claims opens the claims site.
 */
export default function ClaimCard() {
  return (
    <a href="/shipping-claims" className="claim-card group">
      <svg className="claim-card-scene" viewBox="0 0 440 132" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="claimPeaks" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="rgb(var(--blue))" stopOpacity="0.26" />
            <stop offset="1" stopColor="rgb(var(--blue))" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="claim-card-peaks" d="M0 132 L70 74 L104 98 L168 40 L226 96 L276 62 L330 104 L384 70 L440 112 V132 Z" />
        <path className="claim-card-route" d={ROUTE} />
        <circle cx="30" cy="96" r="5" className="claim-card-start" />
        <g transform="translate(392 62)">
          <circle r="31" className="claim-card-ring" />
          <path className="claim-card-shield" d="M0 -23 L19 -16 V1 C19 13 11 20 0 25 C-11 20 -19 13 -19 1 V-16 Z" />
          <path className="claim-card-check" pathLength="1" d="M-8 1 L-2 7 L9 -6" />
        </g>
        <g className="claim-card-parcel">
          <rect x="-15" y="-13" width="30" height="26" rx="4" fill="#f4c78a" />
          <path d="M-15 -4 V-9 a4 4 0 0 1 4 -4 H11 a4 4 0 0 1 4 4 V-4 Z" fill="#e3ab62" />
          <rect x="-4" y="-13" width="8" height="13" fill="#fff" opacity="0.85" />
          <path d="M4 7 H11 M7 4 H11" stroke="#8a5a1c" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </svg>

      <span className="claim-card-text">
        <span className="claim-card-tag">Admin only</span>
        <span className="claim-card-title">Lost, damaged or stolen?</span>
        <span className="claim-card-sub">Tell us what happened to your delivery.</span>
      </span>

      <span className="claim-card-button">
        Claim your shipment
        <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
      </span>
    </a>
  );
}
