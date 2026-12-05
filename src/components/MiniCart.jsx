import React from "react";
import { ShoppingBag } from "lucide-react";
import { useSite } from "../SiteContext";

export default function MiniCart() {
  const { count, setDrawerOpen } = useSite();
  // Stays hidden until something is in the cart, then slides in.
  const hidden = count === 0;

  return (
    <button
      type="button"
      id="miniCart"
      aria-controls="drawer"
      aria-label={`Open cart, ${count} items`}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      onClick={() => setDrawerOpen(true)}
      className={`btn btn-ink group !gap-2 !px-4 !py-2.5${hidden ? " is-empty" : ""}`}
    >
      <ShoppingBag
        size={18}
        strokeWidth={1.8}
        className="transition-transform duration-300 group-hover:-translate-y-0.5"
        aria-hidden="true"
      />

      <span>Cart</span>

      <span
        id="miniCount"
        className="grid h-6 min-w-6 place-items-center rounded-full border border-white/20 bg-white/20 px-1.5 text-xs font-bold tabular-nums text-white"
      >
        {count}
      </span>
    </button>
  );
}