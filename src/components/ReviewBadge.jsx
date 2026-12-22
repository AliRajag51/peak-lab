import React, { useEffect, useState } from "react";
import { Star, ArrowUpRight } from "lucide-react";

// WiserReview's live totals (src/data/reviews.js); re-exported as live bindings.
import { RATING, COUNT } from "../data/reviews";
export { RATING, COUNT } from "../data/reviews";

// Short excerpts of verified 5-star reviews, about ordering, shipping and service.
export const QUOTES = [
  {
    text: "I have used close to 10 sources for peptides and nobody comes close to pricing, shipping and packaging.",
    name: "Charles D.",
  },
  {
    text: "Clean and functional website, easy payment terms, product arrived as expected. Outstanding.",
    name: "Graig W.",
  },
  {
    text: "The shipping is fast and they keep you informed. The orders are packaged safely.",
    name: "Lazaro",
  },
  {
    text: "Ordering was easy. Shipped fast. They even followed up to see if the product was satisfactory.",
    name: "Verified buyer",
  },
];

function Stars({ size = 15 }) {
  return (
    <span className="flex gap-0.5 text-[#f5b301]" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((star) => (
        <Star key={star} size={size} fill="currentColor" strokeWidth={0} />
      ))}
    </span>
  );
}

// The store's own page on WiserReview, where the home page badge goes (Jesse, 23 Dec 2026).
const REVIEWS_URL = "https://rating.wiserreview.com/store/peaklabpeptides-com";

export default function ReviewBadge() {
  const [index, setIndex] = useState(0);

  // Rotate the quote every 5s (skipped when the visitor prefers less motion).
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(
      () => setIndex((current) => (current + 1) % QUOTES.length),
      5000
    );
    return () => clearInterval(timer);
  }, []);

  const quote = QUOTES[index];

  return (
    <a
      href={REVIEWS_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="review-badge"
      aria-label={`Rated ${RATING} out of 5 from ${COUNT} verified reviews. Read the reviews on WiserReview (opens in a new tab).`}
    >
      <span className="review-score">
        <span className="font-display text-[30px] font-bold leading-none tracking-[-0.04em] text-ink">
          {RATING}
        </span>
        <Stars size={13} />
      </span>

      <span className="review-body">
        <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
          <span className="review-stars-inline">
            <Stars size={14} />
          </span>
          <span className="whitespace-nowrap">
            {COUNT} <span className="review-verified">verified </span>reviews
          </span>
          <span className="review-link">
            Read reviews
            <ArrowUpRight size={14} strokeWidth={2.4} aria-hidden="true" />
          </span>
        </span>
        <span key={index} className="review-quote">
          “{quote.text}” <span className="text-ink/45">— {quote.name}</span>
        </span>
      </span>
    </a>
  );
}
