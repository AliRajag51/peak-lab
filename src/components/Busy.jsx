import React, { useEffect, useState } from "react";

/* The turning ring on a button that is waiting for WooCommerce, in the button's own text colour. */
export function Spinner({ className = "" }) {
  return <span aria-hidden="true" className={`btn-spinner ${className}`} />;
}

/* A button's label: the ring and what is happening while it waits, its normal label otherwise. */
export function BusyLabel({ busy, text, children }) {
  if (!busy) return children;
  return (
    <>
      <Spinner />
      <span>{text}</span>
    </>
  );
}

/* For links that leave this site (checkout, Google): busy from the click until the next page shows. It ends
   when the shopper comes back with the browser's Back button, or if the page never opens. */
export function useLeaving() {
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const back = () => setLeaving(false);
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(false), 45000);
    return () => clearTimeout(timer);
  }, [leaving]);
  return [leaving, setLeaving];
}
