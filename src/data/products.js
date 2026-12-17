import { atomizerRows, caseRows, vialRows } from "./catalog";
import { certificatesFor } from "./certificates";

export const COA_LIBRARY = "/coa";

// [size, price, regular price] -> one entry per size, each with its own render.
const sizes = (slug, rows, kits = false) =>
  rows.map(([size, price, was]) => {
    const file = `${slug}-${size.replace(/[ ,]/g, "")}.webp`.toLowerCase();
    return {
      size,
      price,
      was,
      image: `/assets/products/${file}`,
      kit: kits ? `/assets/kits/${file}` : null,
    };
  });

const vial = ({ slug, rows, kits, ...product }) => {
  const options = sizes(slug, rows, kits);
  return {
    category: "peptides",
    form: "Lyophilised powder",
    storage: "−20°C (−4°F) long term",
    ...product,
    image: options[0].image,
    sizes: options,
    coa: certificatesFor(product.id)[0]?.url || COA_LIBRARY,
    url: `/product/${product.id}`,
  };
};

const glp3 = vial({
  id: "glp",
  name: "GLP-3",
  code: "GLP",
  slug: "glp-3",
  vial: "/assets/vials/glp-3-5mg.webp",
  category: "glps",
  className: "GLP research compound",
  description:
    "From the Peak Lab GLPs collection, supplied lyophilised for laboratory research and third-party tested.",
  rows: [
    ["5 mg", 62.71, 86.5],
    ["10 mg", 83.38, 115],
    ["20 mg", 131.23, 181],
    ["30 mg", 175.45, 242],
    ["40 mg", 228.38, 315],
    ["50 mg", 261.73, 361],
    ["60 mg", 287.83, 397],
  ],
  kits: true,
  purity: "99.7%",
  batch: "RT-202607-001",
});

const glp1t = vial({
  id: "glp-1-t",
  name: "GLP-1 T",
  code: "GLP-1",
  slug: "glp-1-t",
  category: "glps",
  className: "GLP research compound",
  description:
    "From the Peak Lab GLPs collection, supplied lyophilised for laboratory research and third-party tested.",
  rows: [
    ["5 mg", 51.48, 71],
    ["10 mg", 66.7, 92],
    ["15 mg", 84.1, 116],
    ["20 mg", 104.4, 144],
    ["30 mg", 117.38, 161.9],
    ["40 mg", 134.49, 185.5],
    ["50 mg", 155.88, 215],
    ["60 mg", 159.86, 220.5],
  ],
  kits: true,
  purity: "99.7%",
  batch: "TR-202607-001",
});

const tesamorelin = vial({
  id: "tesamorelin",
  name: "Tesamorelin",
  code: "TESA",
  slug: "tesamorelin",
  className: "Research peptide",
  description:
    "Research peptide supplied as a lyophilised powder. Third-party tested by HPLC and mass spectrometry.",
  rows: [
    ["5 mg", 56.55, 78],
    ["10 mg", 73.95, 102],
  ],
  kits: true,
  purity: "99.8%",
  batch: "TSM-202604-001",
});

const klow = vial({
  id: "klow",
  name: "KLOW Blend",
  code: "KLOW",
  slug: "klow",
  category: "blends",
  className: "GHK-Cu, TB-500, BPC-157, KPV",
  description:
    "An 80 mg research blend: GHK-Cu 50 mg, TB-500 10 mg, BPC-157 10 mg and KPV 10 mg, supplied lyophilised.",
  rows: [["80 mg", 93.53, 129]],
  kits: true,
  purity: "99.9%",
  batch: "KL-202604-001",
});

const bacWater = vial({
  id: "bac-water",
  name: "Bacteriostatic Water",
  code: "BAC",
  slug: "bac-water",
  category: "supplies",
  className: "With 0.9% benzyl alcohol",
  description:
    "Bacteriostatic water with 0.9% benzyl alcohol for laboratory reconstitution work.",
  form: "Liquid",
  storage: null,
  rows: [
    ["10 ml", 14.4, 18],
    ["3 ml", 14.4, 18],
    ["30 ml", 24, 30],
  ],
  purity: "99.8%",
  batch: "BAC-202604-001",
});

const wolverine = vial({
  id: "wolverine",
  name: "BPC-157 + TB-500",
  code: "BPC+TB",
  slug: "wolverine",
  category: "blends",
  className: "“Wolverine Stack” blend",
  description:
    "BPC-157 and TB-500 in one vial, supplied lyophilised for laboratory research and third-party tested.",
  rows: [
    ["10 mg", 53.65, 74],
    ["20 mg", 79.75, 110],
  ],
  purity: "99.8%",
  batch: "BB-202604-001",
});

const mots = vial({
  id: "mots",
  name: "MOTS-c",
  code: "MOTS",
  slug: "mots-c",
  vial: "/assets/vials/mots-c-10mg.webp",
  className: "Mitochondrial-derived peptide",
  description:
    "Mitochondrial-derived research peptide, supplied lyophilised. Independently tested by HPLC and mass spectrometry.",
  rows: [
    ["10 mg", 36.98, 51],
    ["40 mg", 110.93, 153],
  ],
  kits: true,
  purity: "99.8%",
  batch: "MS-202607-001",
});

const nad = vial({
  id: "nad",
  name: "NAD+",
  code: "NAD+",
  slug: "nad",
  className: "Research coenzyme",
  description:
    "NAD+ supplied lyophilised for laboratory research. Third-party tested by HPLC and mass spectrometry.",
  rows: [
    ["100 mg", 23.2, 32],
    ["500 mg", 50.03, 69],
    ["1000 mg", 90.63, 125],
  ],
  kits: true,
  purity: "99.9%",
  batch: "NJ-202604-001",
});

const bpc = vial({
  id: "bpc",
  name: "BPC-157",
  code: "BPC",
  slug: "bpc-157",
  vial: "/assets/vials/bpc-157-5mg.webp",
  className: "Body Protection Compound 157",
  description:
    "A research peptide supplied as a lyophilised powder. 99%+ purity, verified by HPLC and mass spectrometry at an independent US lab.",
  rows: [
    ["5 mg", 29.73, 41],
    ["10 mg", 48.58, 67],
  ],
  member: "$23.78–$38.86",
  purity: "99.7%",
  batch: "BC-202607-001",
});

const ghk = vial({
  id: "ghk",
  name: "GHK-Cu",
  code: "GHK",
  slug: "ghk-cu",
  vial: "/assets/vials/ghk-cu-50mg.webp",
  className: "Copper tripeptide",
  description:
    "Copper peptide complex, supplied lyophilised for laboratory research. Third-party tested by HPLC and mass spectrometry.",
  rows: [
    ["50 mg", 31.47, 43.4],
    ["100 mg", 44.95, 62],
  ],
  purity: "99.8%",
  batch: "CU-202602-001",
});

const eloralintide = vial({
  id: "glp-4e",
  name: "GLP-4 Eloralintide",
  code: "GLP-4",
  slug: "glp-4-eloralintide",
  category: "glps",
  className: "GLP research compound",
  description:
    "From the Peak Lab GLPs collection, supplied lyophilised for laboratory research.",
  rows: [
    ["5 mg", 108.5, 155],
    ["10 mg", 162.75, 232.5],
  ],
  purity: "99%+",
});

// Research atomizers have no batch certificate of their own yet, so their
// COA link opens the certificates page.
const atomizer = (id, name, price, was) => ({
  id,
  name,
  image: `/assets/products/${id}.webp`,
  category: "sprays",
  className: "Research atomizer",
  description:
    "Pre-measured research atomizer, ready for laboratory work. For research use only.",
  form: "Research atomizer",
  sizes: [{ size: "Atomizer", price, was }],
  purity: "99%+",
  coa: COA_LIBRARY,
  url: `/product/${id}`,
});

// Client's order, matching ngpeptides: GLP-3 first, then GLP-1 T.
export const bestsellers = [glp3, glp1t, tesamorelin, klow, bacWater, wolverine, mots, nad];

// Newest additions to the Peak Lab store, newest first.
export const newArrivals = [
  atomizer("glp-3-atomizer", "GLP-3 Research Atomizer", 196, 280),
  atomizer("cerebrolysin-atomizer", "Cerebrolysin Research Atomizer", 311.5),
  atomizer("glow-atomizer", "GLOW Blend 70mg Research Atomizer", 364.7),
  atomizer("klow-atomizer", "KLOW Blend 80mg Research Atomizer", 364),
  atomizer("epithalon-atomizer", "Epithalon 10mg Research Atomizer", 123.55),
  atomizer("kpv-atomizer", "KPV 10mg Research Atomizer", 168),
  atomizer("sermorelin-atomizer", "Sermorelin 10mg Research Atomizer", 142.8),
  atomizer("dihexa-atomizer", "Dihexa Research Atomizer", 150),
];

const LABELS = {
  glps: "GLP research compound",
  blends: "Research blend",
  peptides: "Research peptide",
  supplies: "Laboratory supply",
};

const moreVials = vialRows.map(({ rows, ...product }) => {
  const item = vial({
    purity: "99%+",
    className: LABELS[product.category],
    description:
      product.form === "Liquid"
        ? "Supplied as a sterile liquid for laboratory research."
        : "Supplied as a lyophilised powder for laboratory research.",
    ...product,
    slug: product.id,
    rows,
  });
  // Kit renders exist only for some sizes.
  item.sizes.forEach((size, index) => {
    if (rows[index][3]) size.kit = size.image.replace("/products/", "/kits/");
  });
  if (product.form === "Liquid") item.storage = null;
  return item;
});

const storageCases = caseRows.map(([id, name, fits, price, was]) => ({
  id,
  name,
  image: `/assets/products/${id}.webp`,
  category: "supplies",
  className: fits,
  description: `A hard-shell case for research vials. ${fits}.`,
  form: "Hard-shell case",
  sizes: [{ size: "Case", price, was }],
  volume: false,
  url: `/product/${id}`,
}));

// Every product the shop, cart, quick view and product pages can look up.
export const products = [
  ...bestsellers,
  bpc,
  ghk,
  eloralintide,
  atomizer("dsip-atomizer", "DSIP Research Atomizer", 141.38, 195),
  ...moreVials,
  ...newArrivals,
  ...atomizerRows.map((row) => atomizer(...row)),
  ...storageCases,
];

// Vials pushed as 10-vial kits on the home page.
export const kitProducts = [glp3, glp1t, klow, tesamorelin];

// The hero lineup: GLP-3 opens in front.
export const heroProducts = [glp3, bpc, ghk, mots];
export const money = (value) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD" });
export const price = (product, size = product.sizes[0]) =>
  size.price == null
    ? product.from == null
      ? null
      : product.from
    : size.price;
export const moreProducts = [
  "TB-500",
  "Wolverine Stack",
  "KLOW Blend",
  "GLOW Blend",
  "Epithalon",
  "NAD+",
  "Ipamorelin",
  "CJC-1295 + Ipamorelin",
  "Semax",
  "Selank",
  "Tesamorelin",
  "Research Atomizers",
  "10-Vial Kits",
];
export const faqs = [
  [
    "What is this peptide intended for?",
    "Laboratory and research use only. Our products are not for human, medical, therapeutic or veterinary use.",
  ],
  [
    "Is the peptide sterile?",
    "Yes. Products are sterile and sealed with a sterility plug and safety cap.",
  ],
  [
    "How is product quality verified?",
    "Every batch goes through internal quality control, then third-party testing at Bioviridian in Texas before it ships. COAs are posted to the site as soon as we receive them.",
  ],
  [
    "What purity can I expect?",
    "99% or higher. Period. The expected purity is listed on each product page and its COA.",
  ],
  [
    "How long does shipping take?",
    "Orders placed before 6pm ET, Monday to Friday, ship the same day. Most US orders arrive in 1–5 business days, and you'll get a tracking email.",
  ],
  [
    "Do you ship internationally?",
    "No. We currently ship within the United States only.",
  ],
  ["What payment methods do you accept?", "All major credit cards and Zelle."],
  [
    "How should I store the peptide?",
    "Store lyophilised powder at −20°C (−4°F) long term and reconstituted solutions at 2–8°C. Most unreconstituted peptides have a 2-year expiration.",
  ],
  [
    "Can I return my order?",
    "For the safety of our researchers and the integrity of our products, we can't accept returns. If your order arrives damaged, email support@peaklabpeptides.com with your order number and photos.",
  ],
];
