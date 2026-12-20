/*
 * WiserReview's embed script (https://embed.wiserreview.com/embed/<id>/widget.js,
 * the same file the live site loads) carries the store's totals inline:
 *   "dataCount":{ ..., "avgrtng":4.9, "prtng":535, "str5":481, ... }
 * avgrtng = average rating, prtng = number of published ratings.
 * Pure: returns { rating, count, updatedAt } or null; never invents a value.
 */
export function parseWiserSummary(script) {
  const text = String(script || "");
  const start = text.indexOf('"dataCount":{');
  if (start < 0) return null;
  const open = text.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < text.length && i < open + 20_000; i += 1) {
    if (text[i] === "{") depth += 1;
    else if (text[i] === "}") {
      depth -= 1;
      if (depth === 0) {
        let data;
        try {
          data = JSON.parse(text.slice(open, i + 1));
        } catch {
          return null;
        }
        const rating = Number(data.avgrtng);
        const count = Number(data.prtng);
        if (!Number.isFinite(rating) || rating < 0 || rating > 5) return null;
        if (!Number.isInteger(count) || count < 0) return null;
        return { rating, count, updatedAt: typeof data.udt === "string" ? data.udt : null };
      }
    }
  }
  return null;
}
