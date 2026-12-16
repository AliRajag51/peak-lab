// Batch certificates. To add one, put the document in public/assets/coa named
// by its lot (LOT.webp) and add a line here. A product can have any number;
// its page lists them newest first and marks the newest as current.
//
// [product id, name, type, purity, lot, sample tested, issued]
export const certificates = [
  ["5-amino-1mq", "5-Amino-1MQ", "Single Peptide", "99.7%", "AM-202607-001", "5 mg", "2026-07-23"],
  ["acetic-acid", "Acetic Acid", "Liquid", "99.82%", "AA-202607-001", "3 ml", "2026-07-29"],
  ["ahk-cu", "AHK-Cu", "Single Peptide", "99.7%", "AU-202607-001", "50 mg", "2026-07-23"],
  ["aod-9604", "AOD-9604", "Single Peptide", "99.9%", "AD-202604-001", "5 mg", "2026-04-30"],
  ["ara-290", "ARA-290", "Single Peptide", "99.7%", "RA-202607-001", "10 mg", "2026-07-23"],
  ["b12", "B12", "Single Peptide", "99.7%", "B12-202607-001", "1 mg", "2026-07-23"],
  ["bac-water", "Bacteriostatic Water", "Liquid", "99.8%", "BAC-202604-001", "3 ml", "2026-04-30"],
  ["bpc", "BPC-157", "Single Peptide", "99.7%", "BC-202607-001", "10 mg", "2026-07-23"],
  ["bpc", "BPC-157", "Single Peptide", "99.1%", "COA2880", "5 mg", "2026-02-11"],
  ["wolverine", "BPC-157 + TB-500 Blend", "Blend", "99.8%", "BB-202604-001", "10 mg", "2026-04-30"],
  ["glp-1-c", "GLP-1 C", "Single Peptide", "99.8%", "CGL-202607-001", "10 mg", "2026-07-23"],
  ["cerebroprotein", "Cerebroprotein Hydrolysate", "Single Peptide", "99.9%", "CBL-202604-001", "60 mg", "2026-04-30"],
  ["cjc-ipamorelin", "CJC-1295 + Ipamorelin Blend", "Blend", "99.9%", "CP-202604-001", "10 mg", "2026-04-30"],
  ["cjc-1295-no-dac", "CJC-1295 no DAC", "Single Peptide", "99.8%", "CND-202604-001", "10 mg", "2026-04-30"],
  ["dermorphin", "Dermorphin", "Single Peptide", "99.7%", "DR-202607-001", "10 mg", "2026-07-23"],
  ["dsip", "DSIP", "Single Peptide", "99.7%", "DS-202607-001", "5 mg", "2026-07-23"],
  ["epithalon", "Epithalon", "Single Peptide", "99.8%", "ET-202604-001", "10 mg", "2026-04-30"],
  ["follistatin-344", "Follistatin", "Single Peptide", "99.9%", "FN-202604-001", "1 mg", "2026-04-30"],
  ["ghk", "GHK-Cu", "Single Peptide", "99.8%", "CU-202602-001", "50 mg", "2026-02-11"],
  ["ghrp-2", "GHRP-2", "Single Peptide", "99.8%", "G2-202607-001", "10 mg", "2026-07-23"],
  ["ghrp-6", "GHRP-6", "Single Peptide", "99.7%", "G6-202607-001", "10 mg", "2026-07-23"],
  ["glutathione", "Glutathione", "Single Peptide", "99.62%", "GTT-202607-001", "1500 mg", "2026-07-27"],
  ["hcg", "HCG", "Single Peptide", "99.8%", "HCG-202604-001", "5,000 IU", "2026-04-30"],
  ["hgh-191aa", "HGH", "Single Peptide", "99.9%", "HGH-202604-001", "10 IU", "2026-04-30"],
  ["hmg", "HMG", "Single Peptide", "99.8%", "MG-202604-001", "75 IU", "2026-04-30"],
  ["igf-1-lr3", "IGF-1 LR3", "Single Peptide", "99.9%", "IGF-202604-001", "1 mg", "2026-04-29"],
  ["ipamorelin", "Ipamorelin", "Single Peptide", "99.9%", "IP-202604-001", "5 mg", "2026-04-30"],
  ["kisspeptin-10", "Kisspeptin-10", "Single Peptide", "99.7%", "KS-202607-001", "5 mg", "2026-07-23"],
  ["klow", "KLOW Blend", "Blend", "99.9%", "KL-202604-001", "80 mg", "2026-04-30"],
  ["kpv", "KPV", "Single Peptide", "99.7%", "KPV-202607-001", "10 mg", "2026-07-27"],
  ["l-carnitine", "L-Carnitine", "Single Peptide", "99.86%", "LC-202607-001", "10 ml", "2026-07-29"],
  ["ll-37", "LL-37", "Single Peptide", "99.6%", "LL-202607-001", "5 mg", "2026-07-23"],
  ["melanotan-1", "Melanotan I", "Single Peptide", "99.7%", "MT-202607-001", "10 mg", "2026-07-23"],
  ["melanotan-2", "Melanotan II", "Single Peptide", "99.9%", "ML-202604-001", "10 mg", "2026-04-30"],
  ["mots", "MOTS-C", "Single Peptide", "99.8%", "MS-202607-001", "10 mg", "2026-07-23"],
  ["mots", "MOTS-C", "Single Peptide", "99.1%", "COA2883", "10 mg", "2026-02-11"],
  ["nad", "NAD+", "Single Peptide", "99.9%", "NJ-202604-001", "100 mg", "2026-04-30"],
  ["pinealon", "Pinealon", "Single Peptide", "99.7%", "PI-202607-001", "10 mg", "2026-07-23"],
  ["pt-141", "PT-141", "Single Peptide", "99.8%", "P41-202607-001", "10 mg", "2026-07-23"],
  ["glp", "GLP-3", "Single Peptide", "99.7%", "RT-202607-001", "10 mg", "2026-07-23"],
  ["glp", "GLP-3", "Single Peptide", "99.64%", "COA2878", "10 mg", "2026-02-11"],
  ["selank", "Selank", "Single Peptide", "99.9%", "SK-202604-001", "11 mg", "2026-04-30"],
  ["glp-1-s", "GLP-1 S", "Single Peptide", "99.8%", "SEM-202607-001", "10 mg", "2026-07-23"],
  ["semax", "Semax", "Single Peptide", "99.8%", "XA-202604-001", "5 mg", "2026-04-30"],
  ["sermorelin", "Sermorelin", "Single Peptide", "99.8%", "SRM-202604-001", "10 mg", "2026-04-30"],
  ["slu-pp-332", "SLU-PP-332", "Single Peptide", "99.11%", "SLU-202602-001", "5 mg", "2026-02-11"],
  ["tb-500", "TB-500", "Single Peptide", "99.8%", "TB-202604-001", "5 mg", "2026-04-30"],
  ["tesamorelin", "Tesamorelin", "Single Peptide", "99.8%", "TSM-202604-001", "5 mg", "2026-04-30"],
  ["thymalin", "Thymalin", "Single Peptide", "99.7%", "TY-202607-001", "10 mg", "2026-07-23"],
  ["thymosin-alpha-1", "Thymosin Alpha-1", "Single Peptide", "99.8%", "TA-202607-001", "5 mg", "2026-07-23"],
  ["glp-1-t", "GLP-1 T", "Single Peptide", "99.7%", "TR-202607-001", "10 mg", "2026-07-23"],
  ["glp-1-t", "GLP-1 T", "Single Peptide", "99.81%", "COA2876", "10 mg", "2026-02-11"],
].map(([product, name, type, purity, batch, tested, issued]) => ({
  product,
  name,
  type,
  purity,
  batch,
  tested,
  issued,
  file: `/assets/coa/${batch}.webp`,
}));

export const certificatesFor = (id) =>
  certificates
    .filter((item) => item.product === id)
    .sort((a, b) => b.issued.localeCompare(a.issued));

export const issuedOn = ({ issued }) =>
  new Date(`${issued}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
