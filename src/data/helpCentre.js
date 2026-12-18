// FAQ wording from the client's own FAQ page (round-2 notes), word for word,
// except that same-day shipping stays Monday to Friday as the client asked
// in round 1. In an answer, [text](/path) becomes a link.
export const HELP_CENTRE = [
  {
    id: "most-asked",
    title: "Most asked questions",
    items: [
      {
        q: "Do you sell on any other websites or platforms?",
        a: [
          "Peak Lab Peptides products are sold through our official website. To help protect your order, make sure you are purchasing directly from our website and contact our support team if you have questions about an account or seller claiming to represent Peak Lab Peptides.",
        ],
      },
      {
        q: "Are your peptides third-party tested?",
        a: [
          "Every lot is tested by an independent laboratory. RP-HPLC is used to verify purity and LC-MS/MS is used to confirm identity. The Certificate of Analysis for each lot is published before it ships.",
          "You can find the certificate for your product in the [COA library](/coa).",
        ],
      },
      {
        q: "Can I change or cancel my order after checkout?",
        a: [
          "Cancellations are possible only before an order ships. Contact us right away with your order number and we will do our best to help. Once an order ships, its shipping address cannot be changed.",
        ],
        link: ["Contact us", "/contact"],
      },
      {
        q: "How do I track my order?",
        a: [
          "Tracking is emailed as soon as your order leaves our facility. You can also look up your shipment on the [Track an order](/track-order) page or in your account.",
        ],
      },
      {
        q: "Do you provide dosing, usage, or guidance?",
        a: [
          "No. We supply research materials and their certificates only. Products are sold for research, laboratory or analytical purposes and are not for human consumption.",
        ],
      },
      {
        q: "What’s included in my order and how will it arrive?",
        a: [
          "Your order includes the products you selected. Each lot has its own Certificate of Analysis, and the certificate is available in the COA library. Orders are shipped using the available shipping method selected at checkout.",
        ],
      },
      {
        q: "How should I store research peptides?",
        a: [
          "Store lyophilized powder at -20°C, away from light, for long-term stability. Once reconstituted for research, keep it refrigerated at 2°C to 8°C.",
        ],
      },
    ],
  },
  {
    id: "products",
    title: "Products, testing & quality",
    items: [
      {
        q: "How do I verify a Certificate of Analysis (COA)?",
        a: [
          "Search for the lot number printed on your vial in the [COA library](/coa), or open the certificate link in your order email.",
        ],
      },
      {
        q: "How pure are your peptides?",
        a: [
          "Every lot we ship meets a 99% minimum purity specification. The exact result for your lot is shown on its Certificate of Analysis.",
        ],
      },
      {
        q: "What does lyophilized (freeze-dried) mean?",
        a: [
          "Lyophilized powder is freeze-dried material. For storage guidance, keep the powder at -20°C and away from light. Once reconstituted for research, keep it refrigerated at 2°C to 8°C.",
        ],
      },
      {
        q: "Do research peptides need cold packs or refrigerated shipping?",
        a: [
          "Please refer to the product and shipping information provided for your order. For storage after delivery, keep lyophilized powder at -20°C, away from light.",
        ],
      },
      {
        q: "What is the shelf life of your peptides?",
        a: [
          "Storage and stability depend on the compound and its handling. Refer to the lot-specific Certificate of Analysis and product information, and store lyophilized powder at -20°C away from light.",
        ],
      },
    ],
  },
  {
    id: "ordering",
    title: "Ordering & payments",
    items: [
      {
        q: "What payment methods do you accept?",
        a: [
          "Pay with Zelle, or with a secure payment link sent to you by email or text after you place your order. Zelle orders earn extra rewards points.",
        ],
      },
      {
        q: "Can I add items to an order after it’s been placed?",
        a: [
          "If you need to change an order, contact us as soon as possible with your order number. We can help only while the order has not shipped.",
        ],
        link: ["Contact us", "/contact"],
      },
      {
        q: "Can you apply a discount code after I’ve placed my order?",
        a: [
          "Any available discount or promotion should be applied during checkout. If you have a question about a completed order, contact our support team with your order number.",
        ],
      },
    ],
  },
  {
    id: "shipping",
    title: "Shipping & delivery",
    items: [
      {
        q: "Where do you ship?",
        a: [
          "Available shipping destinations and methods are shown during checkout. Please enter your shipping address to see the options available for your order.",
        ],
      },
      {
        q: "When do you process orders?",
        a: [
          "Orders placed before 6pm ET ship the same day, Monday to Friday. Orders placed after 6pm ET, or on the weekend, ship the next business day.",
        ],
      },
      {
        q: "How fast will my order arrive?",
        a: [
          "Most US orders arrive within 1 to 5 business days after shipment. Available shipping services and estimated delivery options are shown at checkout.",
        ],
      },
      {
        q: "How much does shipping cost?",
        a: [
          "Orders of $200 or more ship free by 2-Day Air, applied automatically at checkout. Other available shipping rates are shown during checkout.",
        ],
      },
      {
        q: "Which carrier will deliver my order?",
        a: [
          "We ship with USPS and UPS depending on destination and service. Available services may include 2-Day Air, Overnight, 3-Day and 5-Day Ground.",
        ],
      },
      {
        q: "When will I receive tracking?",
        a: [
          "Tracking is emailed as soon as your order leaves our facility. You can also look it up on the [Track an order](/track-order) page or in your account.",
        ],
      },
      {
        q: "Do shipping delays affect peptide stability?",
        a: [
          "Temperature changes during shipping can affect peptide stability, but these impacts are generally nominal at worst. The impact depends on the form of the product. Our peptides ship as freeze-dried (lyophilized) powder. In this form they significantly more stable than when dissolved/reconstituted, and they generally tolerate short or moderate temperature swings in transit without significant degradation.",
          "Lyophilization removes nearly all moisture from the peptide. Water drives most of the chemical reactions that break peptides down, so the dry powder can handle normal shipping conditions, including a few days at room temperature or modest heat.",
          "To keep your peptides in the best condition after delivery, we recommend the following:",
        ],
        list: [
          "Store them promptly. Move unopened vials to a refrigerator (2–8 °C) for short-term storage, or a freezer (−20 °C or colder) for long-term storage.",
          "Let vials reach room temperature before opening. This keeps condensation from forming inside the vial and adding moisture to the powder.",
          "Protect them from light and moisture.  Keep vials sealed and in their original packaging until researched.",
        ],
      },
    ],
  },
  {
    id: "deliveries",
    title: "Lost, delayed & incorrect deliveries",
    items: [
      {
        q: "My tracking says delivered, but I didn’t receive the package.",
        a: [
          "First check around your door and with neighbors, as carriers sometimes leave packages in unexpected spots. If it is still missing, contact us within 7 days of the delivery date and we will open a claim with the carrier.",
        ],
        link: ["Contact us", "/contact"],
      },
      {
        q: "I entered my shipping address incorrectly. Can you fix it?",
        a: [
          "If your order has not shipped yet, contact us right away and we will do our best to update it. Once an order ships, the address cannot be changed.",
        ],
        link: ["Contact us", "/contact"],
      },
      {
        q: "My package looks lost or my tracking has stalled. What should I do?",
        a: [
          "If tracking has not updated, allow time for the carrier to scan the package. If 48 hours pass with no movement, contact us with your order number and tracking details.",
        ],
        link: ["Contact us", "/contact"],
      },
      {
        q: "My order arrived damaged or I received the wrong item.",
        a: [
          "If your shipment arrives damaged, defective or incorrect, report it within 7 days of delivery with your order number, a description of the issue and clear photos. Contact our support team through the [contact form](/contact).",
        ],
      },
    ],
  },
  {
    id: "returns",
    title: "Returns & refunds",
    items: [
      {
        q: "What is your return policy?",
        a: [
          "All sales are final once an order ships, because we can no longer verify how a product was handled or stored. The one exception is a shipment that arrives damaged, defective or incorrect: report it within 7 days of delivery with your order number and clear photos.",
        ],
        link: ["Refund policy", "/refunds"],
      },
      {
        q: "How do I submit a claim for a damaged or incorrect order?",
        a: [
          "Contact us within 7 days of delivery with your order number, a description of the issue and clear photos. You can use the [contact form](/contact) to send the details.",
        ],
      },
      {
        q: "I have a problem with my order. What should I do?",
        a: [
          "Contact our support team with your order number and a description of the issue. You can reach us through the [contact form](/contact).",
        ],
      },
    ],
  },
  {
    id: "support",
    title: "About Peak Lab Peptides & support",
    items: [
      {
        q: "How do I contact your team?",
        a: [
          "Use the [Contact us](/contact) page to send a message. You can contact us about an order, a lot or a certificate, and we will help by text, phone or email.",
        ],
      },
    ],
  },
  {
    id: "research-use",
    title: "Research use & compliance",
    items: [
      {
        q: "What does “research use only” mean?",
        a: [
          "All products are sold for research, laboratory or analytical purposes only and are not for human consumption. They are not intended to diagnose, treat, cure or prevent any disease, and are not a drug, food or cosmetic.",
        ],
      },
      {
        q: "Who can purchase from Peak Lab Peptides?",
        a: [
          "Researchers 21 or older who confirm research-only use at checkout. By purchasing, you confirm you are 21+ and a qualified researcher, and will use the product in line with all applicable laws.",
        ],
      },
    ],
  },
];
