import React from "react";

export default function NotFound() {
  return (
    <div className="wrap py-24 text-center">
      <h1 className="h-section">We can't find that page</h1>
      <p className="mt-3 text-muted">The link may be old, or the product may have moved.</p>
      <a href="/#shop" className="btn btn-ink mt-7">Shop bestsellers</a>
    </div>
  );
}
