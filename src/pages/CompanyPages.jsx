import React from "react";
import { Star } from "lucide-react";
import { products, money } from "../data/products";
import faq from "../data/faq.json";
import { COUNT, QUOTES, RATING } from "../components/ReviewBadge";
import Membership from "../components/Membership";
import { EMAIL, Input, PageHead, PreviewForm, Questions } from "../components/PageKit";

// The wording on these pages is the client's own, carried over from the
// original website. Change it only when the client changes it.

// Heading on the left, content on the right.
function Split({ title, tint = false, children }) {
  return (
    <section className={tint ? "bg-ground" : ""}>
      <div className="wrap grid gap-6 py-12 md:py-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <h2 className="h-section">{title}</h2>
        <div className="prose-text">{children}</div>
      </div>
    </section>
  );
}

function Facts({ items }) {
  return (
    <dl className="divide-y divide-ink/10 border-y border-ink/10">
      {items.map(([name, text]) => (
        <div key={name} className="grid gap-1 py-5 sm:grid-cols-[220px_1fr] sm:gap-8">
          <dt className="font-semibold text-ink">{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

function Quotes({ title, items }) {
  return (
    <section className="wrap py-12 md:py-16">
      <h2 className="h-section">{title}</h2>
      <ul className="mt-7 grid gap-x-14 sm:grid-cols-2">
        {items.map(([text, name]) => (
          <li key={name} className="border-t border-ink/10 py-7">
            <blockquote className="text-[18px] leading-relaxed">{text}</blockquote>
            <p className="mt-3 font-semibold text-muted">{name}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

const Buttons = ({ children }) => <div className="mt-7 flex flex-wrap gap-3">{children}</div>;

export function AboutPage() {
  return (
    <>
      <PageHead title="About Peak Lab Peptides LLC">
        Built on integrity and science — delivering precision-tested, research-grade
        peptides trusted by professionals worldwide.
      </PageHead>
      <Split title="Built on Integrity and Science">
        <p>
          Peak Lab Peptides LLC was founded by an entrepreneur whose journey into peptide
          research began after a serious motorcycle accident resulted in significant
          shoulder injuries. During recovery, extensive research into peptides for tissue
          repair and inflammation reduction revealed promising results in controlled
          trials.
        </p>
        <p>
          This experience led to a commitment to provide reliable, high-purity,
          research-grade peptides. Today, Peak Lab Peptides LLC serves the scientific
          community with a focus on accuracy, consistency, and uncompromising quality.
        </p>
        <p className="font-semibold text-ink">
          Verified Quality. Transparent Results. Trusted Brand.
        </p>
      </Split>
      <Split title="Science You Can Trust. Quality You Can See." tint>
        <p>
          Integrity is the foundation of great science. Our mission is to bring
          transparency, consistency, and verified quality to the peptide marketplace —
          allowing researchers to make confident, informed decisions.
        </p>
        <p>
          Every product we offer is tested by an independent, certified third-party
          laboratory. Each batch is supported by a Certificate of Analysis (COA),
          confirming identity, purity, and potency.
        </p>
        <p>
          We don’t take shortcuts. We don’t rely on marketing claims. We let our data
          speak for itself.
        </p>
      </Split>
      <Split title="Our Promise">
        <Facts
          items={[
            ["Third-Party Lab Testing", "Each peptide batch is tested by accredited laboratories using advanced analytical methods such as HPLC and mass spectrometry."],
            ["Transparency at Every Step", "Certificates of Analysis are provided for every batch, offering full visibility into product quality and verification."],
            ["Responsible Business Practices", "Our labeling, storage, and fulfillment processes follow strict internal standards to ensure precision and reliability."],
            ["Customer-First Service", "Our dedicated support team is available to answer questions and ensure a professional, seamless experience."],
          ]}
        />
      </Split>
      <Split title="Compliance Notice" tint>
        <p>
          All products sold by Peak Lab Peptides LLC are intended strictly for laboratory
          research and development purposes only. They are not for human consumption and
          must be handled by qualified professionals in controlled research environments.
        </p>
      </Split>
    </>
  );
}

export function StandardPage() {
  return (
    <>
      <PageHead title="Peak Lab Standard">
        The Peak Lab Standard defines our commitment to research peptide quality. Every
        batch is independently tested by USA laboratories using HPLC and mass spectrometry
        to verify 99%+ purity. A batch-specific Certificate of Analysis (COA) is included
        with every order. For research use only. Not for human consumption. Not for
        diagnostic or therapeutic use.
      </PageHead>
      <Split title="Laboratory-Grade Purity.">
        <p>99%+ purity guaranteed. Independently tested in U.S. laboratories.</p>
        <div className="mt-6">
          <Facts
            items={[
              ["Third-party tested", "Independent USA labs"],
              ["99%+ purity threshold", "Most batches exceed 99.5%"],
              ["QR codes & lot tracking", "Full batch traceability"],
              ["HPLC Verification Policy", "Product quality guarantee"],
            ]}
          />
        </div>
      </Split>
      <Split title="Better Prices." tint>
        <p>
          Independent verification and disciplined operations eliminate unnecessary
          overhead — not quality.
        </p>
        <p className="font-semibold text-ink">We cut costs. Not corners.</p>
      </Split>
      <Split title="Rigorous Standards. Verified Quality.">
        <Facts
          items={[
            ["Precision Synthesis", "Advanced manufacturing controls and process oversight."],
            ["Verified Purity", "Independent HPLC & MS testing. Batch COAs published."],
            ["Same-Day Fulfillment", "Orders ship quickly from U.S. inventory."],
            ["Exceptional Support", "Real humans. Direct answers. Fast response times."],
          ]}
        />
      </Split>
      <Split title="How We Test Every Batch" tint>
        <p>
          At Peak Lab Peptides, every research peptide is independently verified for purity
          and identity before it ships. Our peptide purity testing process uses two
          complementary analytical methods: High-Performance Liquid Chromatography (HPLC)
          and mass spectrometry (MS).
        </p>
        <div className="mt-6">
          <Facts
            items={[
              ["HPLC Purity Verification", "HPLC is the established standard for peptide purity verification in research settings (see methodology). A sample from each batch is injected into an HPLC system, separated by its chemical components, and measured against total peak area. The result is a purity percentage. All Peak Lab batches must meet a minimum threshold of 99%+ purity. Most batches exceed 99.5%."],
              ["Mass Spectrometry Identity Confirmation", "Mass spectrometry confirms the molecular weight and fragmentation pattern of each peptide, verifying that the correct amino acid sequence was synthesized. HPLC tells us how pure a batch is. Mass spectrometry tells us what it is."],
              ["Third-Party Independent Testing", "All testing is conducted by independent USA-based laboratories — not in-house. This ensures objectivity and gives researchers confidence that results are not self-reported."],
              ["Certificate of Analysis", <>Every order includes a batch-specific Certificate of Analysis (COA) documenting HPLC purity percentage, mass spectrometry identity confirmation, lot number, and testing date. COAs can also be viewed on our <a href="/coa">Certificate of Analysis page</a>.</>],
              ["Our Purity Guarantee", "If independent third-party testing at a licensed facility shows results below labeled purity, we refund the product cost and reasonable testing fees. No questions asked."],
              ["Storage and Handling Standards", "All lyophilized peptides are stored at -20°C prior to shipping. Cold-chain handling protocols are followed to preserve stability during transit."],
            ]}
          />
        </div>
        <p className="mt-6">
          All products are supplied for in vitro laboratory research use only. Not for human
          or veterinary use.
        </p>
      </Split>
      <Quotes
        title="Trusted by Researchers"
        items={[
          ["“I’ve used three different peptide suppliers over the past two years. Peak Lab’s quality matches the premium brands I was paying double for. The COAs give me complete confidence.”", "— Michael T., Verified Customer"],
          ["“Finally, a supplier that doesn’t make me choose between quality and affordability. The third-party testing and transparent COAs sold me immediately.”", "— Sarah K., Verified Customer"],
        ]}
      />
      <section className="wrap pb-12 md:pb-16" aria-label="Peak Lab in numbers">
        <dl className="grid gap-6 border-y border-ink/10 py-8 sm:grid-cols-3">
          {[
            ["45,000+", "Orders Shipped"],
            ["99%+", "Verified Purity Standard"],
            ["100%", "Third-Party Tested"],
          ].map(([figure, name]) => (
            <div key={name} className="flex flex-col-reverse">
              <dt className="text-muted">{name}</dt>
              <dd className="font-display text-[34px] font-bold tracking-[-0.04em]">{figure}</dd>
            </div>
          ))}
        </dl>
      </section>
      <Split title="Product Quality Guarantee" tint>
        <p className="font-semibold text-ink">Premium Quality — 99%+ Purity Guaranteed</p>
        <p>
          All products undergo HPLC testing by independent USA laboratories. If third-party
          testing at a licensed facility shows results below labeled purity, we refund the
          product cost and reasonable testing fees.
        </p>
        <div className="mt-6">
          <Facts items={[["100% Cash Back", "Cost of Product. Reasonable third-party testing fees."]]} />
        </div>
        <h3 className="mt-10 text-[18px] font-bold text-ink">Ready to Experience the Difference?</h3>
        <Buttons>
          <a href="/shop" className="btn btn-ink">Browse the Catalog</a>
          <a href="/membership" className="btn btn-line">Learn About Membership</a>
        </Buttons>
      </Split>
    </>
  );
}

export function ContactPage() {
  return (
    <>
      <PageHead title="Get In Touch With Our Team" />
      <section
        className="wrap grid gap-10 py-10 md:py-14 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-16"
        aria-label="Contact details and form"
      >
        <dl className="space-y-6 text-[16px]">
          {[
            ["Location", "Watertown, South Dakota USA 57201"],
            ["Email", <a href={`mailto:${EMAIL}`}>{EMAIL}</a>],
            ["Phone", <a href="tel:6055242800" className="tnum">605-524-2800</a>],
          ].map(([name, value]) => (
            <div key={name}>
              <dt className="text-[14px] text-muted">{name}</dt>
              <dd className="mt-0.5 break-words font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <PreviewForm button="Submit">
          <Input label="Your name" name="name" autoComplete="name" />
          <Input label="Your email" name="email" type="email" autoComplete="email" />
          <Input label="Subject" name="subject" className="sm:col-span-2" />
          <Input label="Your message (optional)" name="message" rows={6} required={false} className="sm:col-span-2" />
        </PreviewForm>
      </section>
    </>
  );
}

export function WholesalePage() {
  return (
    <>
      <PageHead title="Bulk peptides. Verifiable batches.">
        <p>
          Volume pricing for buyers who need traceability, not just discounts. Every lot we
          ship has a certificate you can look up yourself.
        </p>
        <p className="mt-3 text-[15px]">
          Applications reviewed personally. Response within one business day.
        </p>
      </PageHead>
      <Split title="Bulk pricing. Backed by proof.">
        <Facts
          items={[
            ["Volume pricing", "Discounts scale with order size. Quoted against your actual needs, not a fixed tier table."],
            ["Published batch data", "Purity, test date and lab are live on every product page — before you order, not after."],
            ["Lot-level traceability", "Every vial ships with a lot number tied to a permanent certificate record."],
            ["Direct support", "Real people, fast responses, no ticket queue between you and an answer."],
          ]}
        />
      </Split>
      <Split title="Check a lot before you commit" tint>
        <p>
          Type any lot number into our verification page and you’ll see the certificate for
          that exact batch — purity, test date, testing lab, and the document itself. Try
          one now.
        </p>
        <p>
          Sample lot <strong className="tnum text-ink">BC-202607-001</strong>{" "}
          <a href="/verify?batch=BC-202607-001">Look it up →</a>
        </p>
      </Split>
      <section id="quote">
        <div className="wrap grid gap-8 py-12 md:py-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div className="prose-text">
            <h2 className="h-section mb-4 text-ink">Request a quote</h2>
            <p>Tell us what you need. We’ll respond within one business day.</p>
            <p>
              Every wholesale order carries the same documentation as a single vial —
              third-party certificates, lot numbers, and a permanent per-batch record you
              can confirm yourself.
            </p>
            <p>
              <strong className="text-ink">Research use only.</strong> Wholesale accounts
              are for research, laboratory, and analytical buyers. We don’t supply for human
              or veterinary use, at any volume.
            </p>
          </div>
          <PreviewForm button="Submit inquiry">
            <Input label="Full name" name="name" autoComplete="name" />
            <Input label="Company / institution" name="company" autoComplete="organization" />
            <Input label="Business email" name="email" type="email" autoComplete="email" />
            <Input label="Phone number — optional" name="phone" type="tel" autoComplete="tel" required={false} />
            <Input
              label="Estimated monthly volume"
              name="volume"
              className="sm:col-span-2"
              options={["Under 25 vials/month", "25–100 vials/month", "100–500 vials/month", "500+ vials/month", "Not sure yet — let’s talk"]}
            />
            <Input label="Products of interest" name="products" className="sm:col-span-2" />
            <Input label="Anything else we should know? — optional" name="notes" rows={4} required={false} className="sm:col-span-2" />
          </PreviewForm>
        </div>
      </section>
      <Split title="Prefer to reach out directly?" tint>
        <p><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
        <p>
          Peak Lab wholesale orders are sold for research, laboratory, or analytical
          purposes only. Not for human or veterinary consumption.
        </p>
      </Split>
    </>
  );
}

export function AffiliatesPage() {
  return (
    <>
      <PageHead title="Earn 15% on Every Sale — Join the Peak Lab Affiliate Program">
        Share Peak Lab with researchers and labs. Your referrals get 10% off their first
        order through your link/code. You earn a 15% commission for life on qualifying
        sales, with monthly payouts. Free to join.{" "}
        Already have an account?{" "}
        <a href="/account" className="text-link">Log in to your affiliate dashboard</a>
      </PageHead>
      <Split title="Why Partner With Peak Lab">
        <p>
          Built for researchers who share. Refer with confidence—earn 15% lifetime
          commission and get paid monthly.
        </p>
        <div className="mt-6">
          <Facts
            items={[
              ["15% commission on every sale (lifetime)", "Earn 15% on qualifying purchases made through your referral link or code for as long as the referred customer remains a customer. No cap."],
              ["Monthly payouts", "Commissions are paid monthly. Track referrals, earnings, and payouts in your affiliate dashboard."],
              ["Give 10% off to your referrals (first order)", "Your referrals receive 10% off their first order through your link/code. Strong offer, easy to share."],
            ]}
          />
        </div>
        <p className="mt-6">Terms apply. Commission on qualifying purchases only. Memberships excluded.</p>
      </Split>
      <Split title="How It Works" tint>
        <Facts
          items={[
            ["1. Apply", "Register for free and get approved to start earning."],
            ["2. Get your link & code", "After you join, copy your unique referral link and discount code."],
            ["3. Share & get paid", "Send traffic to Peak Lab. Your referrals receive 10% off their first order, and you earn 15% lifetime commission on qualifying sales with monthly payouts."],
          ]}
        />
        <p className="mt-6">
          Terms apply. Commission on qualifying purchases only. Memberships excluded. See
          full <a href="/affiliate-terms">Terms & Conditions</a>.
        </p>
      </Split>
      <Split title="Your Affiliate Starter Kit">
        <ul className="list-disc space-y-2 pl-5">
          <li>Referral link + discount code</li>
          <li>Message guidelines (research-use-only positioning)</li>
          <li>Dashboard tracking and monthly payouts</li>
        </ul>
      </Split>
      <Quotes
        title="What Affiliates Say"
        items={[
          ['"Since joining Peak Lab\'s affiliate program, I\'ve been able to turn referrals into monthly commissions. The workflow is simple, and payouts help me plan."', "— James P., Researcher"],
          ['"The team is responsive, and the affiliate dashboard makes it easy to track results. I share Peak Lab with confidence knowing the messaging stays research-focused."', "— Sarah T., Researcher"],
        ]}
      />
      <Questions
        title="Frequently Asked Questions"
        items={[
          ["How much can I earn?", "You earn 15% commission on every qualifying purchase made through your referral link or code for as long as the referred customer remains a customer. There's no cap on earnings. Memberships are excluded."],
          ["When do I get paid?", "Commissions are paid monthly. Payout details and thresholds are in the affiliate dashboard and Terms & Conditions."],
          ["Who can join?", "Researchers, educators, labs, and content creators who can refer audiences interested in research-grade peptides are welcome to apply. Accounts are subject to approval."],
          ["What can I share?", "Use your unique referral link and/or discount code. Share via your site, email, or social. Keep all messaging compliant with our research-use-only positioning (no human consumption or therapeutic claims)."],
          ["How long does commission last?", "15% commission lasts for life on qualifying purchases from your referred customers. Terms apply and memberships are excluded."],
          ["Can I promote on social media?", "Yes. We encourage you to share through your link/code and keep your messaging compliant with our research-use-only positioning. Avoid any claims intended for human consumption or therapeutic outcomes."],
        ]}
      />
      <section id="apply" className="bg-ground">
        <div className="wrap grid gap-8 py-12 md:py-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div className="prose-text">
            <h2 className="h-section mb-4 text-ink">Start Earning Today</h2>
            <p>
              Join free. Share your link. Earn 15% lifetime commission on qualifying sales
              with monthly payouts.
            </p>
          </div>
          <PreviewForm button="Become an Affiliate">
            <Input label="Full name" name="name" autoComplete="name" />
            <Input label="Email" name="email" type="email" autoComplete="email" />
            <Input label="Website or social profile" name="site" className="sm:col-span-2" />
            <label className="flex items-start gap-3 text-[14.5px] sm:col-span-2">
              <input type="checkbox" required className="mt-1 size-4 accent-blue-deep" />
              <span>
                I agree to the{" "}
                <a href="/affiliate-terms" target="_blank" className="text-link">Terms & Conditions</a>.
              </span>
            </label>
          </PreviewForm>
        </div>
      </section>
    </>
  );
}

export function RewardsPage() {
  return (
    <>
      <PageHead title="Peak Lab Rewards">
        Earn points on every order. They apply themselves at checkout.
      </PageHead>
      <Split title="How it works">
        <ul className="list-disc space-y-2 pl-5">
          <li>100 Peak Lab Rewards = $1.00</li>
          <li>Minimum 1,000 Rewards to redeem ($10.00)</li>
          <li>Rewards expire 90 days after earning</li>
        </ul>
      </Split>
      <Split title="How to earn" tint>
        <Facts
          items={[
            ["Purchase via Zelle", "500 Rewards per $100"],
            ["Purchase via credit card", "200 Rewards per $100"],
          ]}
        />
        <p className="mt-6">More ways to earn coming soon.</p>
      </Split>
      <Split title="Your balance">
        <p>Log in or create an account to see your Peak Lab Rewards balance.</p>
        <Buttons>
          <a href="/account" className="btn btn-ink">Log in or register</a>
        </Buttons>
      </Split>
      <Split title="Redemption" tint>
        <p>Rewards apply automatically at checkout once you reach 1,000 Rewards. No code needed.</p>
      </Split>
    </>
  );
}

export function ReviewsPage() {
  return (
    <>
      <PageHead title="Reviews">
        Rated {RATING} out of 5 from {COUNT} verified reviews.
      </PageHead>
      <section className="wrap py-10 md:py-14" aria-label="Reviews">
        <ul className="grid gap-x-14 sm:grid-cols-2">
          {QUOTES.map((quote) => (
            <li key={quote.text} className="border-t border-ink/10 py-8">
              <span className="flex gap-0.5 text-[#f5b301]" role="img" aria-label="5 out of 5 stars">
                {[0, 1, 2, 3, 4].map((star) => (
                  <Star key={star} size={17} fill="currentColor" strokeWidth={0} />
                ))}
              </span>
              <blockquote className="mt-3 text-[19px] leading-relaxed">“{quote.text}”</blockquote>
              <p className="mt-3 font-semibold text-muted">{quote.name}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export const TRACKING_FAQS = [
  // The client moved same-day shipping from Saturday to Friday.
  ["When will my order ship?", "Orders placed before 6PM EST ship same day, Monday through Friday. Orders placed after 6PM EST or on the weekend ship the next business day."],
  ["My tracking says \"Label Created\" but hasn't moved. Is that normal?", `Yes — this means UPS has received the shipping label from us but hasn't scanned the package yet. Tracking typically updates within 24 hours of pickup. If 48 hours pass with no movement, contact us at ${EMAIL}.`],
  ["My order says delivered but I didn't receive it.", `First, check around your door and with neighbors — UPS sometimes leaves packages in unexpected spots. If it's still missing after 24 hours, contact us at ${EMAIL} within 48 hours of the marked delivery date and we'll open a claim with the carrier.`],
  ["Can I change my shipping address after ordering?", `If your order hasn't shipped yet, contact us immediately at ${EMAIL} and we'll do our best to update it. Once an order ships, the address cannot be changed.`],
  ["How do I return or exchange an item?", `All Peak Lab products are research-use-only and final sale. However, if your order arrived damaged or incorrect, email ${EMAIL} within 48 hours of delivery. See our Refund Policy for full details.`],
];

const MEMBER_FAQS = [
  ["Can I cancel anytime?", "Yes! 3-Month and yearly research memberships can be cancelled at any time with no penalties. You’ll continue to receive member benefits through the end of your current billing period."],
  ["When does my discount apply?", "Immediately! Your 20% discount applies to your current cart when you add research membership, and to every future order."],
  ["Do I need to buy every month?", "No. Use your research membership whenever you need peptides. There’s no minimum purchase requirement."],
  ["What if I only order occasionally?", "Use the calculator at the top of this page to determine if research membership makes sense for your purchase frequency. For most customers spending $500+, research membership pays for itself in a single order."],
  ["Can I switch between research membership tiers?", "Yes! You can upgrade or downgrade your research membership at any time. Contact support and we’ll help you make the switch."],
  ["Does the 20% discount apply to sale items?", "Yes! Your member discount applies to ALL products, including items already on sale. The 20% off stacks on top of any existing discounts."],
  ["Can I use discount codes with my research membership?", "Absolutely! Your research membership discount works in combination with promo codes and other offers. Apply any discount code at checkout and your member pricing will stack with it."],
  ["Is lifetime research membership cancellable?", "Lifetime research membership is a one-time purchase with ongoing benefits; monthly and yearly can be cancelled anytime."],
  ["When does the lifetime discount apply?", "Immediately—your discount applies to your current cart and all future orders."],
];

export function FaqPage() {
  return (
    <>
      <PageHead title="Frequently Asked Questions">
        Still have questions?{" "}
        <a href="/contact" className="text-link">Contact us</a>.
      </PageHead>
      {faq.map(([category, items]) => (
        <Questions key={category} title={category} items={items} />
      ))}
      <Questions title="Tracking" items={TRACKING_FAQS} />
      <Questions title="Membership" items={MEMBER_FAQS} />
    </>
  );
}

export function MembershipPage() {
  const examples = ["bpc", "glp", "wolverine"].map((id) => products.find((item) => item.id === id));
  return (
    <>
      <Membership page />
      <Split title="20% Off. Every Order. Forever.">
        <p>Peak Lab Research Membership pays for itself in one order for most researchers.</p>
        <div className="mt-6">
          <Facts
            items={[
              ["1. Choose Your Term", "3-Month ($149/3 months), Yearly ($490/yr — save 18%), Lifetime ($1,999 one-time)"],
              ["2. Add to Cart", "Purchase research membership alongside your peptides today"],
              ["3. Save 20% Immediately", "Discount applies to this order and every future order"],
            ]}
          />
        </div>
      </Split>
      <section className="bg-ground" aria-labelledby="member-prices">
        <div className="wrap py-12 md:py-16">
          <h2 id="member-prices" className="h-section">See Your Savings</h2>
          <div className="mt-7 overflow-x-auto">
            {/* Worked out from the store's current prices, so it never goes stale. */}
            <table className="price-table">
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Regular Price</th>
                  <th scope="col">Member Price</th>
                  <th scope="col">You Save</th>
                </tr>
              </thead>
              <tbody>
                {examples.map(({ id, name, sizes: [first] }) => {
                  const member = Math.round(first.price * 80) / 100;
                  return (
                    <tr key={id}>
                      <th scope="row">{name} {first.size}</th>
                      <td>{money(first.price)}</td>
                      <td className="font-bold text-ink">{money(member)}</td>
                      <td>{money(first.price - member)} (20%)</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-5 font-semibold">On a $500 order, members save $100</p>
        </div>
      </section>
      <Split title="How to Use Your Membership">
        <p>Getting your PeakLab Peptides membership benefits takes just a few steps.</p>
        <div className="mt-6">
          <Facts
            items={[
              ["Create an Account", "Before ordering, create an account so your membership is properly linked."],
              ["Log In", "Sign in with your email and password to access member pricing."],
              ["Purchase a Membership", "Choose your membership plan and complete checkout. Activation is automatic."],
              ["Enjoy Member Benefits", "Once active, member-only pricing and discounts are automatically applied at checkout when you’re logged in."],
              ["Manage Your Membership Anytime", "View status, renewal details, or cancel directly from your account dashboard."],
            ]}
          />
        </div>
        <Buttons>
          <a href="/account" className="btn btn-ink">Create Your Member Account</a>
        </Buttons>
        <h3 className="mt-10 text-[18px] font-bold text-ink">Need Help?</h3>
        <p className="mt-2">
          Our support team is here to assist with account access, memberships, or pricing questions.
        </p>
        <p className="mt-2">PeakLab Peptides — Simple Access. Full Control. Member-Only Benefits.</p>
      </Split>
      <section aria-labelledby="options-heading">
        <div className="wrap py-12 md:py-16">
          <h2 id="options-heading" className="h-section">Research Membership Options</h2>
          <div className="mt-7 overflow-x-auto">
            <table className="price-table">
              <thead>
                <tr>
                  <th scope="col">Membership</th>
                  <th scope="col">Cost</th>
                  <th scope="col">Value*</th>
                </tr>
              </thead>
              <tbody>
                <tr><th scope="row">3-Month</th><td>$149/3 months</td><td>Break even in 1 order</td></tr>
                <tr><th scope="row">Yearly (Best Value)</th><td>$490/yr</td><td>Save 18% vs 3-Month</td></tr>
                <tr><th scope="row">Lifetime (Premium)</th><td>$1,999 one-time</td><td>20% off for life</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mt-5 text-[14.5px] text-muted">*Based on $500 average order value</p>
          <Buttons>
            <a href="/lifetime-membership" className="btn btn-line">About Lifetime Membership</a>
          </Buttons>
        </div>
      </section>
      <Questions title="Frequently Asked Questions" items={MEMBER_FAQS} />
    </>
  );
}
