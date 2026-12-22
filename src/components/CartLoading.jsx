import { useSite } from "../SiteContext";

/* The cart before WooCommerce has answered: a loader, or a way to try again. Never "empty". */
export default function CartLoading({ className = "" }) {
  const { cartError, refresh } = useSite();
  const box = `flex min-h-[260px] items-center justify-center gap-3 text-[15px] font-semibold text-muted ${className}`;
  if (cartError) {
    return (
      <div role="alert" className={`${box} flex-col text-center`}>
        <p>Your cart did not load. Your items are still saved.</p>
        <button type="button" onClick={refresh} className="btn btn-ink">Try again</button>
      </div>
    );
  }
  return (
    <p role="status" className={box}>
      <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-blue/25 border-t-blue" />
      Loading your cart…
    </p>
  );
}
