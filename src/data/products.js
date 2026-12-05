export const products = [
  {
    id: "bpc",
    name: "BPC-157",
    code: "BPC",
    image: "/assets/BPC 157 Peptide Vial Mockup.png",
    vial: "/assets/BPC 157 Peptide Vial Mockup-vial.png",
    category: "peptides",
    className: "Body Protection Compound 157",
    description:
      "A research peptide supplied as a lyophilised powder. 99%+ purity, verified by HPLC and mass spectrometry at an independent US lab.",
    sizes: [
      { size: "5 mg", price: 29.73 },
      { size: "10 mg", price: 48.58 },
    ],
    member: "$23.78–$38.86",
    purity: "99.7% (batch BC-202607-001)",
    url: "https://peaklabpeptides.com/products/bpc-157/",
  },
  {
    id: "ghk",
    name: "GHK-Cu",
    code: "GHK",
    image: "/assets/GHK-CU Peak Lab Vial Mockup.png",
    vial: "/assets/GHK-CU Peak Lab Vial Mockup-vial.png",
    category: "peptides",
    className: "Copper tripeptide",
    description:
      "Copper peptide complex, supplied lyophilised for laboratory research. Third-party tested by HPLC and mass spectrometry.",
    sizes: [{ size: "50 mg", price: null }],
    from: 31.47,
    purity: "99%+",
    url: "https://peaklabpeptides.com/shop/",
  },
  {
    id: "glp",
    name: "GLP-3",
    code: "GLP",
    image: "/assets/GLP-3 R Peptide Vial Mockup.png",
    vial: "/assets/GLP-3 R Peptide Vial Mockup-vial.png",
    category: "glps",
    className: "GLP research compound",
    description:
      "From the Peak Lab GLPs collection, supplied lyophilised for laboratory research and third-party tested.",
    sizes: [{ size: "10 mg", price: null }],
    purity: "99%+",
    url: "https://peaklabpeptides.com/product-category/glps/",
  },
  {
    id: "mots",
    name: "MOTS-c",
    code: "MOTS",
    image: "/assets/MOTS-C Peptide Vial Label Mockup.png",
    vial: "/assets/MOTS-C Peptide Vial Label Mockup-vial.png",
    category: "peptides",
    className: "Mitochondrial-derived peptide",
    description:
      "Mitochondrial-derived research peptide, supplied lyophilised. Independently tested by HPLC and mass spectrometry.",
    sizes: [
      { size: "10 mg", price: 36.98 },
      { size: "40 mg", price: 110.93 },
    ],
    purity: "99%+",
    url: "https://peaklabpeptides.com/shop/",
  },
];
export const money = (value) => `$${value.toFixed(2)}`;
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
    "Orders placed before 6pm ET, Monday to Saturday, ship the same day. Most US orders arrive in 1–5 business days, and you'll get a tracking email.",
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
