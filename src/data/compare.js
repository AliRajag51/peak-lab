/*
 * The compare page (/compare): up to four research peptides side by side.
 *
 * From WooCommerce: name, photo, vial size, price, stock, storage. From the live COA
 * library: lot, purity, lab, test date, certificate. Only what neither holds is kept
 * here: the chemical identity of each compound, as the client supplied it (28 Dec 2026).
 * A value nobody has published stays empty and the page says so.
 */

export const MAX_COMPARED = 4;
export const DEFAULT_COMPARED = ["bpc-157", "tb-500", "tesamorelin", "mots-c"];
export const NOT_PUBLISHED = "Not published";

const WHITE = "White lyophilized powder";

// id: the name in the address (?compounds=…). slug: the WooCommerce product.
// mg: only used when WooCommerce does not name the vial's size.
// ms: how the lab confirmed identity, for that one lot; a newer lot shows no method until it is added.
export const COMPOUNDS = [
  { id: "bpc-157", slug: "bpc-157", mg: 5, cas: "137525-51-0", formula: "C62H98N16O22", weight: "1419.5", length: 15, form: WHITE, ms: { "BC-202607-001": "LC-MS/MS" } },
  { id: "tb-500", slug: "tb-500-peptide", mg: 5, cas: "77591-33-4", formula: "C212H350N56O78S", weight: "4964.2", length: 43, form: WHITE, ms: { "TB-202604-001": "MALDI-MS" } },
  { id: "tesamorelin", slug: "tesamorelin", mg: 5, formula: "C221H366N72O67S", weight: "5135.9", length: 44, form: WHITE, ms: { "TSM-202611-001": "LC-MS/MS" } },
  { id: "mots-c", slug: "mots-c-10mg", mg: 10, cas: "1627580-64-6", formula: "C101H152N28O22S2", weight: "2174.6", length: 16, form: WHITE, ms: { "MS-202607-001": "LC-MS/MS" } },
  { id: "ghk-cu", slug: "ghk-cu", mg: 50, weight: "403.2", length: 3, form: "Blue lyophilized powder", ms: { "CU-202602-001": "MALDI-MS" } },
  { id: "glp-3r", slug: "glp-3", mg: 5, weight: "4731.2", form: WHITE, ms: { "RT-202611-001": "LC-MS/MS" } },
  { id: "glp-1-t", slug: "glp-1-t", mg: 5, weight: "4813.5", form: WHITE, ms: { "TR-202611-001": "LC-MS/MS" } },
  { id: "aod9604", slug: "aod-9604", mg: 5, cas: "221231-10-3", formula: "C78H123N23O23S2", weight: "1815.1", length: 16, form: WHITE, ms: { "AD-202604-001": "MALDI-MS" } },
  { id: "dsip", slug: "dsip", mg: 5, formula: "C35H48N10O15", weight: "848.8", length: 9, form: WHITE, ms: { "DS-202607-001": "LC-MS/MS" } },
  { id: "thymosin-alpha-1", slug: "thymosin-alpha-1-peptide", mg: 5, formula: "C129H215N33O55", weight: "3108.3", length: 28, form: WHITE, ms: { "TA-202607-001": "LC-MS/MS" } },
];

const money = (value) => `$${value.toFixed(2)}`;
const mgOf = (size) => Number(/^([\d.]+)\s*mg$/i.exec(size || "")?.[1]) || null;

/**
 * The compounds the store sells today, with their live values.
 * certificateOf(productId) gives the current certificate, dateOf(record) its date in words.
 */
export function compareItems(products, certificateOf, dateOf) {
  return COMPOUNDS.flatMap((compound) => {
    const product = products.find((entry) => entry.id === compound.slug);
    const vial = product?.sizes[0];
    if (!vial || !(vial.price > 0)) return [];
    const mg = mgOf(vial.size) || compound.mg;
    const lot = certificateOf(product.id);
    return [{
      ...compound,
      name: product.name,
      url: product.url,
      image: vial.image || product.image,
      size: `${mg} mg`,
      cartSize: vial.size,
      productId: product.id,
      mg,
      price: vial.price,
      perMg: vial.price / mg,
      inStock: vial.purchasable !== false && vial.inStock !== false,
      storage: product.storage,
      lot: lot?.batch || "",
      purity: lot?.purity || "",
      purityValue: parseFloat(lot?.purity) || null,
      lab: lot?.lab || "",
      tested: lot ? dateOf(lot) : "",
      coa: lot?.url || "",
      identity: compound.ms[lot?.batch] || "",
    }];
  });
}

/** ?compounds=a,b,c -> known ids, no repeats, at most four; the default four when none is usable. */
export function readCompared(value, items) {
  const known = new Set(items.map((item) => item.id));
  const usable = (ids) => [...new Set(ids.map((id) => id.trim().toLowerCase()))].filter((id) => known.has(id)).slice(0, MAX_COMPARED);
  const asked = usable(String(value || "").split(","));
  return asked.length ? asked : usable(DEFAULT_COMPARED);
}

// `get` is the value as text: what the table, "Differences only" and the CSV all go by.
export const GROUPS = [
  {
    id: "identity", name: "Identity", short: "Identity",
    rows: [
      { key: "cas", label: "CAS number", get: (item) => item.cas, mono: true },
      { key: "formula", label: "Molecular formula", get: (item) => item.formula, mono: true },
      { key: "weight", label: "Molecular weight", get: (item) => item.weight && `${item.weight} g/mol` },
      { key: "length", label: "Sequence length", get: (item) => item.length && `${item.length} amino acids` },
    ],
  },
  {
    id: "lot", name: "This lot (5X QC panel)", short: "This lot",
    rows: [
      { key: "lot", label: "Lot number", get: (item) => item.lot, mono: true },
      { key: "purity", label: "Purity by RP-HPLC", kind: "purity", get: (item) => item.purity, help: "RP-HPLC is reverse-phase high-performance liquid chromatography. The lab separates a sample and reports purity as the share of the main peak." },
      { key: "ms", label: "Identity by mass spectrometry", kind: "check", get: (item) => item.identity && `Confirmed by ${item.identity}`, help: "Mass spectrometry checks that the measured mass matches the named compound. The lab uses LC-MS/MS or MALDI-MS, depending on the lot." },
      { key: "endotoxin", label: "Endotoxin LAL screen", get: () => "", help: "An LAL screen uses limulus amebocyte lysate to check a sample for bacterial endotoxin." },
      { key: "sterility", label: "Sterility screen", get: () => "" },
      { key: "metals", label: "Heavy metals ICP-MS", get: () => "", help: "ICP-MS is inductively coupled plasma mass spectrometry. A lab uses it to measure trace metals in a sample." },
      { key: "lab", label: "Testing lab", get: (item) => item.lab },
      { key: "tested", label: "Test date", get: (item) => item.tested },
    ],
  },
  {
    id: "storage", name: "Form and storage", short: "Form and storage",
    rows: [
      { key: "form", label: "Physical form", get: (item) => item.form },
      { key: "storage", label: "Unopened storage", get: (item) => item.storage },
    ],
  },
  {
    id: "documents", name: "Documents", short: "Documents",
    rows: [
      { key: "coa", label: "Certificate of Analysis", kind: "coa", get: (item) => item.coa && `Lot ${item.lot}` },
      { key: "sds", label: "Safety Data Sheet (SDS)", get: () => "" },
    ],
  },
  {
    id: "price", name: "Price and supply", short: "Price and supply",
    rows: [
      { key: "price", label: "Price per vial", get: (item) => `${money(item.price)} per ${item.size} vial` },
      { key: "perMg", label: "Price per mg", kind: "perMg", get: (item) => `${money(item.perMg)} per mg` },
      { key: "volume", label: "10+ vial volume price", get: () => "40% off" },
      { key: "stock", label: "Stock status", kind: "stock", get: (item) => (item.inStock ? "In stock" : "Out of stock") },
      { key: "ships", label: "Fulfillment", get: () => "Same day before 6pm ET, Monday to Friday" },
    ],
  },
];

export const valueOf = (row, item) => row.get(item) || NOT_PUBLISHED;

export const isSame = (row, items) => items.length > 1 && new Set(items.map((item) => valueOf(row, item))).size === 1;

/** Ids with the highest purity and the lowest price per mg; empty when there is nothing to tell apart. */
export function topValues(items) {
  const best = (key, pick) => {
    const values = items.map((item) => item[key]).filter((value) => value != null);
    const top = pick(...values);
    const ids = items.filter((item) => item[key] === top).map((item) => item.id);
    return new Set(items.length > 1 && ids.length < items.length ? ids : []);
  };
  return { purity: best("purityValue", Math.max), perMg: best("perMg", Math.min) };
}

/** The whole table as CSV, for a spreadsheet. */
export function toCsv(items) {
  const lines = [["Specification", ...items.map((item) => item.name)]];
  for (const group of GROUPS) {
    lines.push([group.name]);
    for (const row of group.rows) lines.push([row.label, ...items.map((item) => valueOf(row, item))]);
  }
  return lines.map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\r\n");
}

/** Questions on the page and in its structured data (src/lib/seo.js). */
export const COMPARE_QUESTIONS = [
  ["Why does peptide purity vary between lots?", "Each production batch undergoes separate laboratory testing, so purity percentages can differ between lots of the same peptide. You can check the exact purity percentage by opening the COA for each lot in the comparison table."],
  [`What does “${NOT_PUBLISHED}” mean in the comparison table?`, "We have not published that test result or document for that lot. It does not mean the laboratory did not perform the test."],
  ["How is peptide price per mg calculated?", "The calculation uses the listed vial price divided by its labeled peptide content in milligrams."],
  ["Can I compare more than four research peptides?", "You can compare up to four research peptides side by side. To change your comparison, remove a selected peptide and add another. The address updates with your selections, so you can bookmark your comparison or share it with a research colleague."],
];
