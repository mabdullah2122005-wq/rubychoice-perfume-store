"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import { colorsFor, discountPercent, sizeLabel, sizesFor, soldOutSet } from "@/lib/catalog";
import { useCart } from "./CartProvider";
import FavouriteButton from "./FavouriteButton";
import PhotoMark from "./PhotoMark";
import { useVariantPicker } from "./VariantPicker";
import type { ProductCardData } from "./ProductCard";

/** Size button on the brown card: cream outline, cream when picked, crossed out when it can't be bought. */
function chip(selected: boolean, off: boolean, asking: boolean) {
  const base = "flex h-10 min-w-11 items-center justify-center rounded-[2px] border px-3 text-[13px] font-medium tabular-nums transition";
  if (off) return `${base} slash cursor-not-allowed border-cream/15 text-cream/40`;
  if (selected) return `${base} border-cream bg-cream text-ink`;
  return `${base} text-cream hover:border-cream ${asking ? "border-champagne-soft" : "border-cream/35"}`;
}

/**
 * Phones: the piece from a campaign banner, right under it and in the banner's
 * own brown, so the two read as one. It always shows the colour the model
 * wears (`color`), so it is exactly the item in the photo; the other colours
 * are a link to the product page. Band/cup (or size) buttons and "Add to bag"
 * work like a product card's: Add to bag never guesses a size, it asks for one
 * here and the size tapped next goes straight in the bag.
 */
export default function SetFeature({
  product,
  color,
  className = "",
}: {
  product: ProductCardData;
  /** The colour in the banner photo. */
  color: string;
  className?: string;
}) {
  const picker = useMemo(
    () => ({
      colors: colorsFor(product),
      sizes: sizesFor(product),
      soldOut: [...soldOutSet(product.soldOut)],
      stock: product.stock,
    }),
    [product]
  );
  const v = useVariantPicker(picker, color);
  const { grid, band, cup } = v;
  const [asking, setAsking] = useState(false);
  const [added, setAdded] = useState(false);
  const addedTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(addedTimer.current), []);
  const { addItem } = useCart();

  const shown = v.color;
  const image = shown?.image || product.image;
  const named = v.colors.filter((c) => c.name).length;
  const discount = discountPercent(product.priceCents, product.compareAtCents);
  const href = `/product/${product.slug}${shown?.name && v.colorIdx !== 0 ? `?color=${encodeURIComponent(shown.name)}` : ""}`;

  function putInBag(size: string) {
    addItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      priceCents: product.priceCents,
      image,
      size,
      color: v.colorName,
    });
    setAsking(false);
    setAdded(true);
    window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setAdded(false), 1800);
  }

  /** A size was tapped: finished sizes go straight in the bag after "Add to bag" asked for one. */
  function picked(size: string | undefined) {
    if (asking && size && !v.isOut(size)) putInBag(size);
  }

  let line: string;
  if (v.thisColorOut) line = `Sold out in ${v.colorName}`;
  else if (v.size) line = `Size: ${sizeLabel(v.size)}`;
  else if (grid && band) line = `Band ${band} · ${asking ? "choose your" : "pick a"} cup`;
  else if (grid && cup) line = `Cup ${cup} · ${asking ? "choose your" : "pick a"} band`;
  else if (grid) line = asking ? "Choose your band & cup" : "Pick your band & cup";
  else line = asking ? "Choose your size" : "Pick your size";

  const row = (label: string, options: { value: string; on: boolean; off: boolean; pick: () => void }[]) => (
    <div className="mt-2.5 flex items-center gap-3">
      <span className="w-9 shrink-0 text-[10px] uppercase tracking-[0.18em] text-cream/60">{label}</span>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`${label} size`}>
        {options.map((o) => {
          const off = o.off || v.soldOut || v.thisColorOut;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={o.on}
              aria-label={off ? `${label} ${o.value}, sold out` : `${label} ${o.value}`}
              disabled={off}
              onClick={o.pick}
              className={chip(o.on, off, asking)}
            >
              {o.value}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className={`relative text-cream ${className}`}
      style={{
        // Starts in the colours of the photo's bottom edge, then deepens a little.
        background:
          "linear-gradient(to bottom, rgb(46 20 8 / 0) 0%, rgb(46 20 8 / 0.32) 100%), linear-gradient(to right, #7a4224 0%, #8f512e 30%, #9e5a35 52%, #a3603a 100%)",
      }}
    >
      <div className="mx-auto max-w-xl px-5 pb-8 pt-6">
        <div className="flex items-start gap-4">
          <div data-photo className="relative w-[44%] max-w-[15rem] shrink-0">
            <Link
              href={href}
              tabIndex={-1}
              aria-hidden="true"
              className="relative block aspect-[4/5] overflow-hidden rounded-[2px] bg-cream-dark shadow-[0_22px_40px_-22px_rgba(20,8,2,0.9)] ring-1 ring-cream/25"
            >
              <Image src={image} alt={`${product.name}${shown?.name ? ` in ${shown.name}` : ""}`} fill sizes="(max-width: 768px) 44vw, 240px" className="object-cover" />
              <PhotoMark />
            </Link>
            <div className="absolute right-1.5 top-1.5 z-10">
              <FavouriteButton product={{ id: product.id, slug: product.slug, name: product.name, image: product.image, priceCents: product.priceCents }} />
            </div>
          </div>

          <div className="min-w-0 flex-1 pt-1">
            <p className="text-[9.5px] font-medium uppercase tracking-[0.28em] text-champagne-soft">In the picture</p>
            <h3 className="mt-2 font-serif text-[length:clamp(17px,4.9vw,22px)] leading-snug">
              <Link href={href} className="transition hover:text-champagne-soft">
                {product.name}
              </Link>
            </h3>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-[16px] tracking-wide">
              {formatPrice(product.priceCents)}
              {discount > 0 && <s className="text-[12px] text-cream/60">{formatPrice(product.compareAtCents!)}</s>}
            </p>
            {shown?.name && (
              <p className="mt-3 flex items-center gap-2 text-[12px] text-cream/85">
                <span className="h-4 w-4 shrink-0 rounded-full ring-1 ring-cream/50 ring-offset-1 ring-offset-[#8f512e]" style={{ backgroundColor: shown.hex }} aria-hidden="true" />
                {shown.name}
              </p>
            )}
            {named > 1 && (
              <Link href={href} className="mt-2 inline-block text-[11px] text-cream/75 underline decoration-cream/30 underline-offset-4 transition hover:text-cream">
                Also in {named - 1} more colour{named > 2 ? "s" : ""}
              </Link>
            )}
          </div>
        </div>

        {/* Sizes (a row with one choice is left out: the line above names it) */}
        {v.showSizes && (
          <div className="mt-6 border-t border-cream/15 pt-4">
            <p className={`text-[12px] ${v.thisColorOut || (asking && !v.sizeReady) ? "font-medium text-champagne-soft" : "text-cream/80"}`} aria-live="polite">
              {line}
            </p>
            {grid ? (
              <>
                {grid.bands.length > 1 &&
                  row(
                    "Band",
                    grid.bands.map((b) => ({
                      value: b,
                      on: band === b,
                      off: !v.bandOk(b),
                      pick: () => {
                        v.pickBand(b);
                        picked(cup ? grid.sizeFor(b, cup) : undefined);
                      },
                    }))
                  )}
                {grid.cups.length > 1 &&
                  row(
                    "Cup",
                    grid.cups.map((x) => ({
                      value: x,
                      on: cup === x,
                      off: !v.cupOk(x),
                      pick: () => {
                        v.pickCup(x);
                        picked(band ? grid.sizeFor(band, x) : undefined);
                      },
                    }))
                  )}
              </>
            ) : (
              row(
                "Size",
                v.sizes.map((s) => ({
                  value: s,
                  on: v.flatSize === s,
                  off: v.isOut(s),
                  pick: () => {
                    v.pickFlat(s);
                    picked(s);
                  },
                }))
              )
            )}
          </div>
        )}

        <div className="mt-5 flex gap-2">
          {v.soldOut || v.thisColorOut ? (
            <Link
              href={href}
              className="flex h-12 flex-1 items-center justify-center rounded-[2px] border border-cream/50 text-[11px] font-medium uppercase tracking-[0.2em] text-cream transition hover:bg-cream hover:text-ink"
            >
              {v.soldOut ? "Notify me" : "See other colours"}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => (v.sizeReady ? putInBag(v.size) : setAsking(true))}
              aria-label={`Add ${product.name}${v.colorName ? ` in ${v.colorName}` : ""} to bag`}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[2px] bg-cream text-[11px] font-medium uppercase tracking-[0.22em] text-ink transition hover:bg-champagne-soft active:scale-[0.99]"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8z" />
                <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
              </svg>
              <span aria-live="polite">{added ? "Added ✓" : asking && !v.sizeReady ? "Choose a size" : "Add to bag"}</span>
            </button>
          )}
          <Link
            href={href}
            className="flex h-12 items-center justify-center rounded-[2px] border border-cream/40 px-4 text-[11px] font-medium uppercase tracking-[0.2em] text-cream transition hover:border-cream"
          >
            Details
          </Link>
        </div>
      </div>
    </div>
  );
}
