/*
 * Reads Peak Lab's published COA library page
 * (https://peaklabpeptides.com/certificate-of-analysis/) into report records.
 *
 * Each card on that page is a `<div class="coa-card" data-category="…"
 * data-report="{json}">` whose JSON carries name, imageUrl, purity, method,
 * lab, batch, date and history (earlier batches). The card also prints its
 * type ("Single Peptide") and the batch number it shows; that printed batch is
 * kept as `batchShown`, because the JSON has carried a typo before
 * (GTT-202701-001 for GTT-202607-001).
 *
 * Pure: no I/O, so it runs in tests against a saved copy of the page.
 */

const ENTITIES = { quot: '"', amp: "&", apos: "'", lt: "<", gt: ">", nbsp: " " };

export function decodeEntities(text) {
  return String(text).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === "#") {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

const textOf = (html) => decodeEntities(String(html).replace(/<[^>]*>/g, "")).trim();
const clean = (value, max = 300) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const safeUrl = (value) => (/^https:\/\/[^\s"'<>]+$/i.test(clean(value, 600)) ? clean(value, 600) : "");

function entryOf(raw) {
  return {
    imageUrl: safeUrl(raw?.imageUrl),
    purity: clean(raw?.purity, 20),
    method: clean(raw?.method, 60),
    lab: clean(raw?.lab, 80),
    batch: clean(raw?.batch, 40),
    date: clean(raw?.date, 40),
  };
}

/** HTML of the COA library page -> report records (same shape as the fixture). */
export function parseCoaLibrary(html) {
  const reports = [];
  const cards = String(html).split(/<div\s+class="coa-card"/i).slice(1);
  for (const card of cards) {
    const head = card.slice(0, card.indexOf(">") + 1);
    const json = head.match(/data-report="([^"]*)"/i)?.[1];
    if (!json) continue;
    let raw;
    try {
      raw = JSON.parse(decodeEntities(json));
    } catch {
      continue;
    }
    const entry = entryOf(raw);
    const name = clean(raw?.name, 120);
    if (!name || !entry.batch) continue;

    const category = clean(head.match(/data-category="([^"]*)"/i)?.[1], 30);
    const type = textOf(card.match(/class="card-category"[^>]*>([\s\S]*?)<\/div>/i)?.[1] || "");
    const shown = textOf(
      card.match(/class="meta-key"[^>]*>\s*Batch\s*<\/div>\s*<div[^>]*class="meta-val[^"]*"[^>]*>([\s\S]*?)<\/div>/i)?.[1] || "",
    );

    reports.push({
      name,
      ...entry,
      history: (Array.isArray(raw?.history) ? raw.history : []).map(entryOf).filter((h) => h.batch),
      batchShown: /^[A-Z0-9-]{3,40}$/i.test(shown) ? shown : entry.batch,
      category,
      type,
    });
  }
  return reports;
}
