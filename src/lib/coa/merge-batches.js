import { compoundOfBatch } from "./batches.js";

/*
 * The COA library page is written by hand, so a batch added in WordPress (Batch
 * Verification, the list the client keeps) is missing from it until someone
 * edits the page. This puts the two together: the page keeps its wording and
 * earlier batches, and every listed batch is there, the active one first.
 */

const upper = (value) => String(value || "").trim().toUpperCase();
const numberOf = (report) => upper(report.batchShown || report.batch);
const isLink = (url) => /^https?:\/\//i.test(String(url || ""));
const percent = (value) => {
  const text = String(value ?? "").trim();
  return /^\d+(\.\d+)?$/.test(text) ? `${text}%` : text;
};

/** The page's own three groups, from the name, for a product the page does not have. */
function categoryOf(name) {
  if (/\b(water|acid|carnitine|lipo-?c|b12)\b/i.test(name)) return "liquid";
  if (/\+|\bblend\b|\bstack\b/i.test(name)) return "blend";
  return "single";
}

const entryOf = (row) => ({
  imageUrl: String(row.coa_file_url).replace(/^http:/i, "https:"),
  exact: true, // the file itself, as chosen in WordPress: not a smaller copy to swap
  purity: percent(row.purity_result),
  method: "",
  lab: row.lab_name || "",
  batch: upper(row.batch_number),
  date: row.test_date || "",
});

const newestFirst = (a, b) =>
  Number(Boolean(b.is_active)) - Number(Boolean(a.is_active)) || String(b.test_date).localeCompare(String(a.test_date));

/**
 * reports: parseCoaLibrary() of the page. batches: rows of the companion's
 * /batches route. Returns a new list; a batch without a document is left out.
 */
export function mergeBatches(reports = [], batches = []) {
  const merged = [...reports];
  const byCompound = new Map();
  for (const row of batches) {
    const code = upper(row?.compound_code) || compoundOfBatch(row?.batch_number);
    if (!code || !row.batch_number || !isLink(row.coa_file_url)) continue;
    byCompound.set(code, [...(byCompound.get(code) || []), row]);
  }

  for (const [code, unsorted] of byCompound) {
    const rows = [...unsorted].sort(newestFirst);
    const at = merged.findIndex((report) => compoundOfBatch(numberOf(report)) === code);

    if (at < 0) {
      const [current, ...older] = rows;
      const report = {
        ...entryOf(current),
        name: current.product_name || code,
        category: categoryOf(current.product_name || ""),
        history: older.map(entryOf),
      };
      // The page is in alphabetical order: put the new one in its place.
      const next = merged.findIndex((other) => String(other.name).localeCompare(report.name, "en", { sensitivity: "base" }) > 0);
      merged.splice(next < 0 ? merged.length : next, 0, report);
      continue;
    }

    const report = merged[at];
    const known = new Set([upper(report.batch), numberOf(report), ...(report.history || []).map((entry) => upper(entry.batch))]);
    const missing = rows.filter((row) => !known.has(upper(row.batch_number)));
    const active = rows.find((row) => row.is_active);
    const isCurrent = !active || [upper(report.batch), numberOf(report)].includes(upper(active.batch_number));

    if (isCurrent) {
      if (missing.length) merged[at] = { ...report, history: [...missing.map(entryOf), ...(report.history || [])] };
      continue;
    }
    // A newer batch is active than the one on the page: it becomes the current one.
    const { imageUrl, purity, method, lab, date } = report;
    const earlier = [
      ...missing.filter((row) => row !== active).map(entryOf),
      { imageUrl, purity, method, lab, date, batch: numberOf(report) },
      ...(report.history || []).filter((entry) => upper(entry.batch) !== upper(active.batch_number)),
    ];
    merged[at] = { ...report, ...entryOf(active), batchShown: "", history: earlier };
  }
  return merged;
}
