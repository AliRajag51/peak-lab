import React, { useState } from "react";
import { FileCheck, ShieldCheck, Truck } from "lucide-react";
import { useSite } from "../SiteContext";
import { products, bestsellers, money } from "../data/products";
import { hasVolume, lineTotal, nextTier } from "../data/pricing";
import useDispatchClock from "../useDispatchClock";
import ProductCard from "../components/ProductCard";
import NotFound from "./NotFound";
import { CoaLink, SaleBadge, Stepper, VolumePicker, WasPrice } from "../components/ProductBits";

function ShipsLine() {
  const { shipsToday, shipsOn, countdown } = useDispatchClock();
  return shipsToday ? (
    <>
      Order in the next <strong className="tnum">{countdown}</strong> and it ships today.
    </>
  ) : (
    <>
      Order now and it ships <strong>{shipsOn}</strong>.
    </>
  );
}

function Product({ product }) {
  const { add } = useSite();
  const [sizeIndex, setSizeIndex] = useState(0);
  const [quantity, setQuantity] = useState(() =>
    new URLSearchParams(location.search).get("qty") === "10" ? 10 : 1
  );

  const variant = product.sizes[sizeIndex];
  const volume = hasVolume(product);
  const total = lineTotal(product, variant.price, quantity);
  const saving = variant.price * quantity - total;
  const next = nextTier(product, quantity);
  const showKit = quantity >= 10 && variant.kit;
  const related = bestsellers.filter((item) => item.id !== product.id).slice(0, 4);

  const specs = [
    ["Purity", product.purity],
    ["Batch", product.batch],
    ["Form", product.form],
    ["Storage", product.storage],
    ["Lab", "Bioviridian · College Station, TX"],
    ["Member price", product.member],
  ].filter(([, value]) => value);

  return (
    <>
      <div className="wrap pb-14 pt-8 md:pb-20">
        <nav aria-label="Breadcrumb" className="mb-5 text-[13px] text-muted">
          <a href="/" className="hover:text-blue-deep">Home</a> <span aria-hidden="true">/</span>{" "}
          <a href="/#shop" className="hover:text-blue-deep">Shop</a> <span aria-hidden="true">/</span>{" "}
          <span className="text-ink" aria-current="page">{product.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          <figure className="relative aspect-square self-start overflow-hidden rounded-[24px] bg-soft lg:sticky lg:top-24">
            <img
              src={showKit ? variant.kit : variant.image || product.image}
              alt={showKit ? `Ten ${product.name} ${variant.size} vials` : `${product.name} ${variant.size}`}
              className="h-full w-full object-cover"
            />
            <SaleBadge variant={variant} className="absolute left-4 top-4" />
            <CoaLink product={product} className="absolute bottom-4 left-4" />
          </figure>

          <div className="min-w-0">
            <h1 className="h-section">{product.name}</h1>
            <p className="mt-2 font-semibold text-blue-deep">{product.className}</p>
            <p className="mt-4 max-w-[60ch] leading-relaxed text-muted">{product.description}</p>

            <p className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-display tnum text-[32px] font-bold tracking-tight">{money(variant.price)}</span>
              <WasPrice variant={variant} className="text-lg" />
              {volume && <span className="text-[14px] text-muted">per vial</span>}
            </p>

            {product.sizes.length > 1 && (
              <fieldset className="mt-6">
                <legend className="mb-2 text-[14px] font-semibold">Size</legend>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size, index) => (
                    <button
                      key={size.size}
                      type="button"
                      className="size-chip"
                      aria-pressed={index === sizeIndex}
                      onClick={() => setSizeIndex(index)}
                    >
                      {size.size}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {volume && (
              <div className="mt-6">
                <h2 className="mb-2 text-[14px] font-semibold">Buy more, save more</h2>
                <VolumePicker product={product} variant={variant} quantity={quantity} onChange={setQuantity} />
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Stepper label="Quantity" quantity={quantity} onChange={setQuantity} />
              <button
                type="button"
                className="btn btn-ink min-h-[48px] flex-1 basis-[220px]"
                onClick={() => add(product.id, variant.size, quantity)}
              >
                <span>
                  Add to cart · <span className="tnum">{money(total)}</span>
                </span>
              </button>
            </div>

            <p className="mt-3 min-h-[1.5em] text-[14px] text-muted" aria-live="polite">
              {saving > 0.004 && (
                <strong className="text-blue-deep">You save {money(saving)}. </strong>
              )}
              {next && `Add ${next.min - quantity} more for ${next.saving}.`}
            </p>

            <ul className="mt-6 space-y-3 border-t border-ink/10 pt-6 text-[14.5px]">
              <li className="flex gap-3">
                <Truck size={19} className="mt-0.5 shrink-0 text-blue-deep" aria-hidden="true" />
                <span>
                  <ShipsLine /> Same-day shipping before 6pm ET, Monday to Friday. Free over $200.
                </span>
              </li>
              <li className="flex gap-3">
                <FileCheck size={19} className="mt-0.5 shrink-0 text-blue-deep" aria-hidden="true" />
                <span>
                  Third-party tested.{" "}
                  <a
                    href={product.coa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-blue-deep underline underline-offset-4"
                  >
                    View the certificate of analysis
                  </a>
                </span>
              </li>
              <li className="flex gap-3">
                <ShieldCheck size={19} className="mt-0.5 shrink-0 text-blue-deep" aria-hidden="true" />
                <span>For laboratory research use only. Not for human or veterinary use.</span>
              </li>
            </ul>

            <dl className="mt-6 divide-y divide-ink/[0.07] border-y border-ink/[0.07] text-[14px]">
              {specs.map(([key, value]) => (
                <div key={key} className="flex justify-between gap-4 py-3">
                  <dt className="text-muted">{key}</dt>
                  <dd className="text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <section className="bg-ground py-12 md:py-16" aria-labelledby="related-heading">
        <div className="wrap">
          <h2 id="related-heading" className="h-section mb-7">More bestsellers</h2>
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-[15px] lg:grid-cols-4">
            {related.map((item, index) => (
              <ProductCard key={item.id} product={item} index={index} />
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export default function ProductPage({ id }) {
  const product = products.find((item) => item.id === id);
  return product ? <Product key={id} product={product} /> : <NotFound />;
}
