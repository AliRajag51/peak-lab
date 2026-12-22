import { compoundOfBatch } from "../lib/coa/batches.js";

/*
 * Certificates of analysis: Peak Lab's REAL published COAs, read live from
 * WordPress's batch list and its certificate-of-analysis page (name, purity,
 * method, lab, batch, test date, document, earlier batches) by
 * src/lib/coa/library.js on the server and installed here with
 * setCoaLibrary() (in the browser, with the catalogue). There is no saved copy
 * and nothing is typed in by hand: a field WordPress does not carry stays empty.
 * Documents stay on WordPress (wp-content/uploads) and are shown through the
 * Next image optimizer.
 */

const TYPE_BY_CATEGORY = { single: "Single Peptide", blend: "Blend", liquid: "Liquid" };

const isoDate = (text) => {
  // The batch list has 2026-12-16; the page has "July 27, 2026".
  if (/^\d{4}-\d{2}-\d{2}/.test(String(text))) return String(text).slice(0, 10);
  const date = new Date(`${text} UTC`);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

// WordPress serves a 768px copy in the history entries; the full image is "-scaled".
const fullSize = (url) => String(url || "").replace(/-\d+x\d+(\.(?:png|jpe?g|webp))$/i, "-scaled$1");

function record(report, entry, latest) {
  const batch = latest ? report.batchShown || report.batch : entry.batch;
  return {
    // The storefront product, linked by compound once the catalogue is installed.
    product: null,
    name: report.name,
    type: report.type || TYPE_BY_CATEGORY[report.category] || "Single Peptide",
    category: report.category,
    purity: entry.purity,
    batch,
    issued: isoDate(entry.date),
    method: entry.method || "",
    lab: entry.lab || "",
    tested: "",
    code: "",
    received: "",
    weight: "",
    content: "",
    identity: "",
    // The certificate document on WordPress.
    file: entry.exact ? entry.imageUrl : fullSize(entry.imageUrl),
    latest,
    url: `/coa/${batch.toLowerCase()}`,
  };
}

function build(reports) {
  const list = reports.flatMap((report) => [
    record(report, report, true),
    ...(report.history || []).map((entry) => record(report, entry, false)),
  ]);
  // Compound code per record, as the plugin derives it from the batch number.
  // Older numbers ("BPC206") take the compound of their card's current batch.
  for (const item of list) item.compound = compoundOfBatch(item.batch);
  for (const report of reports) {
    const current = list.find((item) => item.latest && item.name === report.name && item.compound);
    for (const item of list) if (!item.compound && item.name === report.name && current) item.compound = current.compound;
  }
  // The plugin keeps one active batch per compound: the published (latest) one.
  for (const item of list) item.active = item.latest;
  return list;
}

// Empty until the live library is installed (ES live binding).
export let certificates = [];
export let coaLibraryMeta = { source: "unavailable", fetchedAt: null };

/**
 * Install the COA library read from the live page (server: src/lib/coa/library.js;
 * browser: passed with the catalogue). Ignored when empty, so a failed read
 * keeps the last good one. Idempotent per payload.
 */
let installedReports = null;
export function setCoaLibrary(coa) {
  if (!coa || coa.reports === installedReports || !Array.isArray(coa.reports) || !coa.reports.length) return;
  installedReports = coa.reports;
  certificates = build(coa.reports);
  coaLibraryMeta = { source: coa.source || "live", fetchedAt: coa.fetchedAt || null };
}

export const certificateAt = (slug) => certificates.find((item) => item.url === `/coa/${slug}`);

// Product id -> compound code, registered by the catalogue store so that every
// product sharing a compound (vial, kit, atomizer) lists the same batches,
// exactly as the plugin links them by SKU.
const compoundById = new Map();
export function registerCompounds(entries) {
  compoundById.clear();
  for (const [id, compound] of entries) if (compound) compoundById.set(id, compound);
}

export const certificatesFor = (id) => {
  const compound = compoundById.get(id);
  return certificates
    .filter((item) => (compound ? item.compound === compound : item.product === id))
    .sort((a, b) => Number(b.latest) - Number(a.latest) || b.issued.localeCompare(a.issued));
};

export const issuedOn = ({ issued }, month = "short") =>
  issued
    ? new Date(`${issued}T00:00:00Z`).toLocaleDateString("en-US", { month, day: "numeric", year: "numeric", timeZone: "UTC" })
    : "";

/** A real published certificate to illustrate verification (current BPC-157 batch, else any current one). */
export const sampleCertificate = () =>
  certificates.find((item) => item.latest && item.compound === "BC") ||
  certificates.find((item) => item.latest) ||
  null;
