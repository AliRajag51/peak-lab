// Batch certificates. To add one, put the document in public/assets/coa named
// by its lot (LOT.webp) and add a line here. A product can have any number;
// its page lists them newest first and marks the newest as current.
//
// [product id, name, type, purity, lot, sample tested, issued,
//  lab verification code, received, molecular weight, content, identity method]
export const certificates = [
  ["5-amino-1mq", "5-Amino-1MQ", "Single Peptide", "99.7%", "AM-202607-001", "5 mg", "2026-07-23", "COA6666", "2026-07-16", "159.2", "5.42 mg", "LC-MS/MS"],
  ["acetic-acid", "Acetic Acid", "Liquid", "99.82%", "AA-202607-001", "3 ml", "2026-07-29", "COA6667", "2026-07-27", "60.1", "3.86 mg", "LC-MS/MS"],
  ["ahk-cu", "AHK-Cu", "Single Peptide", "99.7%", "AU-202607-001", "50 mg", "2026-07-23", "COA6668", "2026-07-16", "416.9", "51.96 mg", "LC-MS/MS"],
  ["aod-9604", "AOD-9604", "Single Peptide", "99.9%", "AD-202604-001", "5 mg", "2026-04-30", "COA3948", "2026-04-23", "1815.1", "5.41 mg", "MALDI-MS"],
  ["ara-290", "ARA-290", "Single Peptide", "99.7%", "RA-202607-001", "10 mg", "2026-07-23", "COA6664", "2026-07-16", "1257.1", "10.96 mg", "LC-MS/MS"],
  ["b12", "B12", "Single Peptide", "99.7%", "B12-202607-001", "1 mg", "2026-07-23", "COA6674", "2026-07-16", "1355.4", "1.39 mg", "LC-MS/MS"],
  ["bac-water", "Bacteriostatic Water", "Liquid", "99.8%", "BAC-202604-001", "3 ml", "2026-04-30", "COA3956", "2026-04-23", "91.0", "1.008%", "MALDI-MS"],
  ["bpc", "BPC-157", "Single Peptide", "99.7%", "BC-202607-001", "10 mg", "2026-07-23", "COA6663", "2026-07-16", "1419.5", "10.65 mg", "LC-MS/MS"],
  ["bpc", "BPC-157", "Single Peptide", "99.1%", "COA2880", "5 mg", "2026-02-11", "COA2880", "2026-02-09", "1419.2", "6.08 mg", "MALDI-MS"],
  ["wolverine", "BPC-157 + TB-500 Blend", "Blend", "99.8%", "BB-202604-001", "10 mg", "2026-04-30", "COA3955", "2026-04-23", "1419.5, 4964.2", "5.26, 5.48 mg", "MALDI-MS"],
  ["glp-1-c", "GLP-1 C", "Single Peptide", "99.8%", "CGL-202607-001", "10 mg", "2026-07-23", "COA6686", "2026-06-16", "4409.1", "11.09 mg", "LC-MS/MS"],
  ["cerebroprotein", "Cerebroprotein Hydrolysate", "Single Peptide", "99.9%", "CBL-202604-001", "60 mg", "2026-04-30", "COA3966", "2026-04-23", "<10 KDa", "60.97 mg", "MALDI-MS"],
  ["cjc-ipamorelin", "CJC-1295 + Ipamorelin Blend", "Blend", "99.9%", "CP-202604-001", "10 mg", "2026-04-30", "COA3952", "2026-04-23", "3367.9, 711.8", "6.14, 4.37 mg", "MALDI-MS"],
  ["cjc-1295-no-dac", "CJC-1295 no DAC", "Single Peptide", "99.8%", "CND-202604-001", "10 mg", "2026-04-30", "COA3962", "2026-04-23", "3367.9", "10.37 mg", "MALDI-MS"],
  ["dermorphin", "Dermorphin", "Single Peptide", "99.7%", "DR-202607-001", "10 mg", "2026-07-23", "COA6678", "2026-06-16", "802.9", "10.24 mg", "LC-MS/MS"],
  ["dsip", "DSIP", "Single Peptide", "99.7%", "DS-202607-001", "5 mg", "2026-07-23", "COA6672", "2026-07-16", "848.8", "5.31 mg", "LC-MS/MS"],
  ["epithalon", "Epithalon", "Single Peptide", "99.8%", "ET-202604-001", "10 mg", "2026-04-30", "COA3960", "2026-04-23", "390.4", "10.24 mg", "MALDI-MS"],
  ["follistatin-344", "Follistatin", "Single Peptide", "99.9%", "FN-202604-001", "1 mg", "2026-04-30", "COA3967", "2026-04-23", "38 KDa", "1.32 mg", "MALDI-MS"],
  ["ghk", "GHK-Cu", "Single Peptide", "99.8%", "CU-202602-001", "50 mg", "2026-02-11", "COA2876", "2026-02-06", "403.2", "49.88 mg", "MALDI-MS"],
  ["ghrp-2", "GHRP-2", "Single Peptide", "99.8%", "G2-202607-001", "10 mg", "2026-07-23", "COA6681", "2026-06-16", "817.9", "10.64 mg", "LC-MS/MS"],
  ["ghrp-6", "GHRP-6", "Single Peptide", "99.7%", "G6-202607-001", "10 mg", "2026-07-23", "COA6665", "2026-07-16", "873.3", "10.11 mg", "LC-MS/MS"],
  ["glutathione", "Glutathione", "Single Peptide", "99.62%", "GTT-202607-001", "1500 mg", "2026-07-27", "COA6661", "2026-07-16", "307.3", "1507.83 mg", "LC-MS/MS"],
  ["hcg", "HCG", "Single Peptide", "99.8%", "HCG-202604-001", "5,000 IU", "2026-04-30", "COA3957", "2026-04-23", "37.9 KDa", "", "MALDI-MS"],
  ["hgh-191aa", "HGH", "Single Peptide", "99.9%", "HGH-202604-001", "10 IU", "2026-04-30", "COA3954", "2026-04-23", "22.1 KDa", "", "MALDI-MS"],
  ["hmg", "HMG", "Single Peptide", "99.8%", "MG-202604-001", "75 IU", "2026-04-30", "COA3949", "2026-04-23", "30 KDa", "", "MALDI-MS"],
  ["igf-1-lr3", "IGF-1 LR3", "Single Peptide", "99.9%", "IGF-202604-001", "1 mg", "2026-04-29", "COA3947", "2026-04-23", "9117.6", "1.26 mg", "MALDI-MS"],
  ["ipamorelin", "Ipamorelin", "Single Peptide", "99.9%", "IP-202604-001", "5 mg", "2026-04-30", "COA3961", "2026-04-23", "711.8", "5.34 mg", "MALDI-MS"],
  ["kisspeptin-10", "Kisspeptin-10", "Single Peptide", "99.7%", "KS-202607-001", "5 mg", "2026-07-23", "COA6673", "2026-07-16", "1302.5", "5.14 mg", "LC-MS/MS"],
  ["klow", "KLOW Blend", "Blend", "99.9%", "KL-202604-001", "80 mg", "2026-04-30", "COA3953", "2026-04-23", "403.2, 4964.2, 1419.5, 342.4", "50.54, 10.25, 10.62, 10.29 mg", "MALDI-MS"],
  ["kpv", "KPV", "Single Peptide", "99.7%", "KPV-202607-001", "10 mg", "2026-07-27", "COA6696", "2026-07-16", "342.3", "11.06 mg", "LC-MS/MS"],
  ["l-carnitine", "L-Carnitine", "Single Peptide", "99.86%", "LC-202607-001", "10 ml", "2026-07-29", "COA6660", "2026-07-27", "161.2", "11.37 ml", "LC-MS/MS"],
  ["ll-37", "LL-37", "Single Peptide", "99.6%", "LL-202607-001", "5 mg", "2026-07-23", "COA6676", "2026-07-16", "4493.2", "5.12 mg", "LC-MS/MS"],
  ["melanotan-1", "Melanotan I", "Single Peptide", "99.7%", "MT-202607-001", "10 mg", "2026-07-23", "COA6675", "2026-07-16", "1646.8", "10.71 mg", "LC-MS/MS"],
  ["melanotan-2", "Melanotan II", "Single Peptide", "99.9%", "ML-202604-001", "10 mg", "2026-04-30", "COA3946", "2026-04-23", "1024.2", "10.18 mg", "MALDI-MS"],
  ["mots", "MOTS-C", "Single Peptide", "99.8%", "MS-202607-001", "10 mg", "2026-07-23", "COA6680", "2026-06-16", "2174.6", "10.29 mg", "LC-MS/MS"],
  ["mots", "MOTS-C", "Single Peptide", "99.1%", "COA2883", "10 mg", "2026-02-11", "COA2883", "2026-02-09", "2174.6", "11.31 mg", "MALDI-MS"],
  ["nad", "NAD+", "Single Peptide", "99.9%", "NJ-202604-001", "100 mg", "2026-04-30", "COA3963", "2026-04-23", "663.4", "101.52 mg", "MALDI-MS"],
  ["pinealon", "Pinealon", "Single Peptide", "99.7%", "PI-202607-001", "10 mg", "2026-07-23", "COA6685", "2026-06-16", "418.4", "10.89 mg", "LC-MS/MS"],
  ["pt-141", "PT-141", "Single Peptide", "99.8%", "P41-202607-001", "10 mg", "2026-07-23", "COA6670", "2026-07-16", "1025.2", "10.55 mg", "LC-MS/MS"],
  ["glp", "GLP-3", "Single Peptide", "99.7%", "RT-202607-001", "10 mg", "2026-07-23", "COA6671", "2026-07-16", "4731.2", "10.38 mg", "LC-MS/MS"],
  ["glp", "GLP-3", "Single Peptide", "99.64%", "COA2878", "10 mg", "2026-02-11", "COA2878", "2026-02-09", "4731", "10.18 mg", "MALDI-MS"],
  ["selank", "Selank", "Single Peptide", "99.9%", "SK-202604-001", "11 mg", "2026-04-30", "COA3950", "2026-04-23", "751.9", "11.35 mg", "MALDI-MS"],
  ["glp-1-s", "GLP-1 S", "Single Peptide", "99.8%", "SEM-202607-001", "10 mg", "2026-07-23", "COA6679", "2026-06-16", "4113.6", "10.18 mg", "LC-MS/MS"],
  ["semax", "Semax", "Single Peptide", "99.8%", "XA-202604-001", "5 mg", "2026-04-30", "COA3964", "2026-04-23", "813.9", "5.39 mg", "MALDI-MS"],
  ["sermorelin", "Sermorelin", "Single Peptide", "99.8%", "SRM-202604-001", "10 mg", "2026-04-30", "COA3959", "2026-04-23", "3357.9", "5.69 mg", "MALDI-MS"],
  ["slu-pp-332", "SLU-PP-332", "Single Peptide", "99.11%", "SLU-202602-001", "5 mg", "2026-02-11", "COA2881", "2026-02-06", "290.2", "5.18 mg", "MALDI-MS"],
  ["tb-500", "TB-500", "Single Peptide", "99.8%", "TB-202604-001", "5 mg", "2026-04-30", "COA3965", "2026-04-23", "4964.2", "5.24 mg", "MALDI-MS"],
  ["tesamorelin", "Tesamorelin", "Single Peptide", "99.8%", "TSM-202604-001", "5 mg", "2026-04-30", "COA3958", "2026-04-23", "5135.9", "5.33 mg", "MALDI-MS"],
  ["thymalin", "Thymalin", "Single Peptide", "99.7%", "TY-202607-001", "10 mg", "2026-07-23", "COA6682", "2026-06-16", "858.9", "10.37 mg", "LC-MS/MS"],
  ["thymosin-alpha-1", "Thymosin Alpha-1", "Single Peptide", "99.8%", "TA-202607-001", "5 mg", "2026-07-23", "COA6687", "2026-06-16", "3108.3", "5.48 mg", "LC-MS/MS"],
  ["glp-1-t", "GLP-1 T", "Single Peptide", "99.7%", "TR-202607-001", "10 mg", "2026-07-23", "COA6669", "2026-07-16", "4813.5", "10.89 mg", "LC-MS/MS"],
  ["glp-1-t", "GLP-1 T", "Single Peptide", "99.81%", "COA2876", "10 mg", "2026-02-11", "COA2876", "2026-02-06", "4813.1", "10.88 mg", "MALDI-MS"],
].map(([product, name, type, purity, batch, tested, issued, code, received, weight, content, method]) => ({
  product,
  name,
  type,
  purity,
  batch,
  tested,
  issued,
  code,
  received,
  // Bare numbers are grams per mole; the rest carry their own unit.
  weight: /[a-z]/i.test(weight) ? weight : `${weight} g/mol`,
  content,
  method,
  file: `/assets/coa/${batch}.webp`,
  // Each certificate has its own page, linked back to its product.
  url: `/coa/${product}-${batch.toLowerCase()}`,
}));

export const certificateAt = (slug) => certificates.find((item) => item.url === `/coa/${slug}`);

export const certificatesFor = (id) =>
  certificates
    .filter((item) => item.product === id)
    .sort((a, b) => b.issued.localeCompare(a.issued));

export const issuedOn = ({ issued }, month = "short") =>
  new Date(`${issued}T00:00:00Z`).toLocaleDateString("en-US", {
    month,
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
