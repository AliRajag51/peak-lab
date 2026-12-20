/*
 * Store rating shown on the site. Starts from the design's figures (taken from
 * the WiserReview store page) and is replaced by WiserReview's live totals when
 * the server could read them (src/lib/reviews/wiser.js, passed with the catalogue).
 */
export let RATING = "4.9";
export let COUNT = 531;

export function setReviewSummary(summary) {
  if (!summary || !Number.isFinite(summary.rating) || !Number.isInteger(summary.count)) return;
  RATING = summary.rating.toFixed(1);
  COUNT = summary.count;
}
