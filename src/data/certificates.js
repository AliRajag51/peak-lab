import { compoundOfBatch } from "../lib/coa/batches.js";
import library from "../../fixtures/coa/live-coa-library.json" with { type: "json" };

/*
 * Certificates of analysis — Peak Lab's REAL published COAs.
 *
 * Source: the live COA library page, read anonymously and cached
 * (COA_SOURCE=live, src/lib/coa/library.js), or fixtures/coa/live-coa-library.json,
 * a read-only snapshot of the same page (default, and the fallback). The COA library (https://peaklabpeptides.com/certificate-of-analysis/, each
 * card's data-report: name, purity, method, lab, batch, test date, document,
 * earlier batches). Documents stay on WordPress (wp-content/uploads); nothing
 * is copied or modified. The production data lives in the Batch Verification
 * plugin (wp_pl_batches), which has no read API in this phase — see
 * docs/production-requirements.md (R1) for the endpoint that would replace
 * this snapshot.
 *
 * LAB_DETAILS adds what the cards do not carry (storefront product id, sample
 * tested, lab verification code, received date, molecular weight, measured
 * content, identity method), keyed by batch number.
 */

const LAB_LOCATION = "College Station, TX"; // Bioviridian, as on the live product batch panel

// batch -> [product id, sample tested, lab code, received, molecular weight, content, identity method]
const LAB_DETAILS = {
  "AM-202607-001": ["5-amino-1mq","5 mg","COA6666","2026-07-16","159.2","5.42 mg","LC-MS/MS"],
  "AA-202607-001": ["acetic-acid","3 ml","COA6667","2026-07-27","60.1","3.86 mg","LC-MS/MS"],
  "AU-202607-001": ["ahk-cu","50 mg","COA6668","2026-07-16","416.9","51.96 mg","LC-MS/MS"],
  "AD-202604-001": ["aod-9604","5 mg","COA3948","2026-04-23","1815.1","5.41 mg","MALDI-MS"],
  "RA-202607-001": ["ara-290","10 mg","COA6664","2026-07-16","1257.1","10.96 mg","LC-MS/MS"],
  "B12-202607-001": ["b12","1 mg","COA6674","2026-07-16","1355.4","1.39 mg","LC-MS/MS"],
  "BAC-202604-001": ["bac-water","3 ml","COA3956","2026-04-23","91.0","1.008%","MALDI-MS"],
  "BC-202607-001": ["bpc","10 mg","COA6663","2026-07-16","1419.5","10.65 mg","LC-MS/MS"],
  "BPC206": ["bpc","5 mg","COA2880","2026-02-09","1419.2","6.08 mg","MALDI-MS"],
  "BB-202604-001": ["wolverine","10 mg","COA3955","2026-04-23","1419.5, 4964.2","5.26, 5.48 mg","MALDI-MS"],
  "CGL-202607-001": ["glp-1-c","10 mg","COA6686","2026-06-16","4409.1","11.09 mg","LC-MS/MS"],
  "CBL-202604-001": ["cerebroprotein","60 mg","COA3966","2026-04-23","<10 KDa","60.97 mg","MALDI-MS"],
  "CP-202604-001": ["cjc-ipamorelin","10 mg","COA3952","2026-04-23","3367.9, 711.8","6.14, 4.37 mg","MALDI-MS"],
  "CND-202604-001": ["cjc-1295-no-dac","10 mg","COA3962","2026-04-23","3367.9","10.37 mg","MALDI-MS"],
  "DR-202607-001": ["dermorphin","10 mg","COA6678","2026-06-16","802.9","10.24 mg","LC-MS/MS"],
  "DS-202607-001": ["dsip","5 mg","COA6672","2026-07-16","848.8","5.31 mg","LC-MS/MS"],
  "ET-202604-001": ["epithalon","10 mg","COA3960","2026-04-23","390.4","10.24 mg","MALDI-MS"],
  "FN-202604-001": ["follistatin-344","1 mg","COA3967","2026-04-23","38 KDa","1.32 mg","MALDI-MS"],
  "CU-202602-001": ["ghk","50 mg","COA2876","2026-02-06","403.2","49.88 mg","MALDI-MS"],
  "G2-202607-001": ["ghrp-2","10 mg","COA6681","2026-06-16","817.9","10.64 mg","LC-MS/MS"],
  "G6-202607-001": ["ghrp-6","10 mg","COA6665","2026-07-16","873.3","10.11 mg","LC-MS/MS"],
  "GTT-202607-001": ["glutathione","1500 mg","COA6661","2026-07-16","307.3","1507.83 mg","LC-MS/MS"],
  "HCG-202604-001": ["hcg","5,000 IU","COA3957","2026-04-23","37.9 KDa","","MALDI-MS"],
  "HGH-202604-001": ["hgh-191aa","10 IU","COA3954","2026-04-23","22.1 KDa","","MALDI-MS"],
  "MG-202604-001": ["hmg","75 IU","COA3949","2026-04-23","30 KDa","","MALDI-MS"],
  "IGF-202604-001": ["igf-1-lr3","1 mg","COA3947","2026-04-23","9117.6","1.26 mg","MALDI-MS"],
  "IP-202604-001": ["ipamorelin","5 mg","COA3961","2026-04-23","711.8","5.34 mg","MALDI-MS"],
  "KS-202607-001": ["kisspeptin-10","5 mg","COA6673","2026-07-16","1302.5","5.14 mg","LC-MS/MS"],
  "KL-202604-001": ["klow","80 mg","COA3953","2026-04-23","403.2, 4964.2, 1419.5, 342.4","50.54, 10.25, 10.62, 10.29 mg","MALDI-MS"],
  "KPV-202607-001": ["kpv","10 mg","COA6696","2026-07-16","342.3","11.06 mg","LC-MS/MS"],
  "LC-202607-001": ["l-carnitine","10 ml","COA6660","2026-07-27","161.2","11.37 ml","LC-MS/MS"],
  "LL-202607-001": ["ll-37","5 mg","COA6676","2026-07-16","4493.2","5.12 mg","LC-MS/MS"],
  "MT-202607-001": ["melanotan-1","10 mg","COA6675","2026-07-16","1646.8","10.71 mg","LC-MS/MS"],
  "ML-202604-001": ["melanotan-2","10 mg","COA3946","2026-04-23","1024.2","10.18 mg","MALDI-MS"],
  "MS-202607-001": ["mots","10 mg","COA6680","2026-06-16","2174.6","10.29 mg","LC-MS/MS"],
  "MOTS206": ["mots","10 mg","COA2883","2026-02-09","2174.6","11.31 mg","MALDI-MS"],
  "NJ-202604-001": ["nad","100 mg","COA3963","2026-04-23","663.4","101.52 mg","MALDI-MS"],
  "PI-202607-001": ["pinealon","10 mg","COA6685","2026-06-16","418.4","10.89 mg","LC-MS/MS"],
  "P41-202607-001": ["pt-141","10 mg","COA6670","2026-07-16","1025.2","10.55 mg","LC-MS/MS"],
  "RT-202607-001": ["glp","10 mg","COA6671","2026-07-16","4731.2","10.38 mg","LC-MS/MS"],
  "RT206": ["glp","10 mg","COA2878","2026-02-09","4731","10.18 mg","MALDI-MS"],
  "SK-202604-001": ["selank","11 mg","COA3950","2026-04-23","751.9","11.35 mg","MALDI-MS"],
  "SEM-202607-001": ["glp-1-s","10 mg","COA6679","2026-06-16","4113.6","10.18 mg","LC-MS/MS"],
  "XA-202604-001": ["semax","5 mg","COA3964","2026-04-23","813.9","5.39 mg","MALDI-MS"],
  "SRM-202604-001": ["sermorelin","10 mg","COA3959","2026-04-23","3357.9","5.69 mg","MALDI-MS"],
  "SLU-202602-001": ["slu-pp-332","5 mg","COA2881","2026-02-06","290.2","5.18 mg","MALDI-MS"],
  "TB-202604-001": ["tb-500","5 mg","COA3965","2026-04-23","4964.2","5.24 mg","MALDI-MS"],
  "TSM-202604-001": ["tesamorelin","5 mg","COA3958","2026-04-23","5135.9","5.33 mg","MALDI-MS"],
  "TY-202607-001": ["thymalin","10 mg","COA6682","2026-06-16","858.9","10.37 mg","LC-MS/MS"],
  "TA-202607-001": ["thymosin-alpha-1","5 mg","COA6687","2026-06-16","3108.3","5.48 mg","LC-MS/MS"],
  "TR-202607-001": ["glp-1-t","10 mg","COA6669","2026-07-16","4813.5","10.89 mg","LC-MS/MS"],
  "TRZ206": ["glp-1-t","10 mg","COA2876","2026-02-06","4813.1","10.88 mg","MALDI-MS"],
};

const TYPE_BY_CATEGORY = { single: "Single Peptide", blend: "Blend", liquid: "Liquid" };

const isoDate = (text) => {
  const date = new Date(`${text} UTC`);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

// WordPress serves a 768px copy in the history entries; the full image is "-scaled".
const fullSize = (url) => String(url || "").replace(/-\d+x\d+(\.(?:png|jpe?g|webp))$/i, "-scaled$1");

function record(report, entry, latest) {
  const batch = latest ? report.batchShown || report.batch : entry.batch;
  const [product, tested, code, received, weight, content, identity] = LAB_DETAILS[batch] || [];
  return {
    product: product || null,
    name: report.name,
    type: report.type || TYPE_BY_CATEGORY[report.category] || "Single Peptide",
    category: report.category,
    purity: entry.purity,
    batch,
    issued: isoDate(entry.date),
    method: entry.method || "HPLC + MS",
    lab: entry.lab || "Bioviridian",
    labLocation: LAB_LOCATION,
    tested: tested || "",
    code: code || "",
    received: received || "",
    weight: weight ? (/[a-z]/i.test(weight) ? weight : `${weight} g/mol`) : "",
    content: content || "",
    identity: identity || "",
    // The certificate document on WordPress.
    file: fullSize(entry.imageUrl),
    latest,
    url: `/coa/${product || "batch"}-${batch.toLowerCase()}`,
  };
}

function build(reports) {
  const list = reports.flatMap((report) => [
    record(report, report, true),
    ...(report.history || []).map((entry) => record(report, entry, false)),
  ]);
  // Compound code per record, as the plugin derives it from the batch number.
  // Older numbers ("BPC206") take the compound of the same product's batches.
  for (const item of list) item.compound = compoundOfBatch(item.batch);
  for (const item of list) {
    if (item.compound) continue;
    item.compound = list.find((other) => other.product === item.product && other.compound)?.compound || null;
  }
  // The plugin keeps one active batch per compound: the published (latest) one.
  for (const item of list) item.active = item.latest;
  return list;
}

// The saved snapshot until the live library is installed (ES live binding).
export let certificates = build(library.reports);
export let coaLibraryMeta = { source: "snapshot", fetchedAt: library.fetchedAt };

/**
 * Install the COA library read from the live page (server: src/lib/coa/library.js;
 * browser: passed with the catalogue). Ignored when empty, so a failed read
 * keeps the snapshot. Idempotent per payload.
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
