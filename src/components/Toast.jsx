import React from "react";
import { Check } from "lucide-react";
import { useSite } from "../SiteContext";

export default function Toast() {
  const { toast } = useSite();

  return (
    <div
      id="toast"
      role="status"
      aria-live="polite"
      className={`toast${toast ? " on" : ""}`}
    >
      {toast?.message && (
        <div className={`flex w-max max-w-[calc(100vw-32px)] items-center gap-3 rounded-2xl border bg-white px-4 py-3 text-sm font-semibold shadow-[0_12px_40px_rgb(var(--ink)/0.12)] ${toast.error ? "border-red-200 text-red-700" : "border-blue/20 text-ink"}`}>
          {toast.message}
        </div>
      )}
      {toast?.product && (
        <div className="flex w-max max-w-[calc(100vw-32px)] items-center gap-3 rounded-2xl border border-blue/20 bg-white p-2.5 pr-4 shadow-[0_12px_40px_rgb(var(--ink)/0.12)]">
          {/* Product Image */}
          <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-[#E2E3EE]">
            <img
              src={toast.product.image || toast.product.vial}
              alt={toast.product.name}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Product Information */}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">
              {toast.quantity > 1 && `${toast.quantity} × `}
              {toast.product.name}
            </p>

            <p className="mt-0.5 text-xs font-medium text-muted">
              {toast.size ? `${toast.size} · ` : ""}Added to cart
            </p>
          </div>

          {/* Success Indicator */}
          <span className="ml-2 grid size-8 shrink-0 place-items-center rounded-full border border-blue/15 bg-blue/10 text-blue-deep">
            <Check size={17} strokeWidth={2.5} aria-hidden="true" />
          </span>
        </div>
      )}
    </div>
  );
}
