"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import {
  colorSoldOut,
  colorsFor,
  discountPercent,
  firstAvailableColor,
  sizesFor,
  soldOutSet,
  tagsFor,
  variantKey,
  ONE_SIZE,
} from "@/lib/catalog";
import { useCart } from "./CartProvider";
import FavouriteButton from "./FavouriteButton";
import StarRating from "./StarRating";

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category?: string;
  style?: string;
  priceCents: number;
  compareAtCents: number | null;
  stock: number;
  image: string;
  /** Prisma Json columns — parsed with lib/catalog helpers. */
  colors?: unknown;
  sizeOptions?: unknown;
  tags?: unknown;
  /** "size|colour" keys marked sold out (lib/catalog.ts). */
  soldOut?: unknown;
  /** Pass `reviews: { select: { rating: true } }` from the query to show stars. */
  reviews?: { rating: number }[];
};

const MAX_SWATCHES = 5;
/** Matches the cart's per-line cap (CartProvider MAX_QTY). */
const MAX_QTY = 10;

export default function ProductCard({
  product,
  priority = false,
}: {
  product: ProductCardData;
  priority?: boolean;
}) {
  const { addItem } = useCart();
  const colors = colorsFor(product);
  const sizes = sizesFor(product);
  const needsSize = !(sizes.length === 1 && sizes[0] === ONE_SIZE);
  const outSet = soldOutSet(product.soldOut);

  const [colorIdx, setColorIdx] = useState(() => firstAvailableColor(colors, sizes, outSet));
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [added, setAdded] = useState(false);
  const sizeRef = useRef<HTMLSelectElement>(null);

  const color = colors[colorIdx] ?? colors[0];
  const shown = colors[previewIdx ?? colorIdx] ?? color;
  const image = shown.image || product.image;
  const soldOut = product.stock <= 0 || colors.every((c) => colorSoldOut(sizes, outSet, c.name));
  const colorOut = colorSoldOut(sizes, outSet, color.name);
  const isOut = (s: string) => outSet.has(variantKey(s, color.name));

  function pickColor(i: number) {
    setColorIdx(i);
    if (size && outSet.has(variantKey(size, colors[i].name))) setSize("");
  }
  const lowStock = !soldOut && product.stock <= 5;
  const maxQty = Math.max(1, Math.min(MAX_QTY, product.stock));
  const discount = discountPercent(product.priceCents, product.compareAtCents);
  const isPack = tagsFor(product).includes("value-pack");
  const reviewCount = product.reviews?.length ?? 0;
  const avgRating =
    reviewCount > 0 ? product.reviews!.reduce((s, r) => s + r.rating, 0) / reviewCount : null;
  const href = `/product/${product.slug}${color.name ? `?color=${encodeURIComponent(color.name)}` : ""}`;
  const selectId = `size-${product.id}`;

  function add() {
    if (soldOut || colorOut) return;
    if (needsSize && (!size || isOut(size))) {
      setSizeError(true);
      sizeRef.current?.focus();
      return;
    }
    addItem(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        image: color.image || product.image,
        size: needsSize ? size : ONE_SIZE,
        color: color.name,
      },
      qty
    );
    setQty(1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-[4/5] overflow-hidden bg-cream-dark">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
          <Image
            src={image}
            alt={`${product.name}${shown.name ? ` in ${shown.name}` : ""}`}
            fill
            preload={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px"
            className="object-cover transition duration-[1.2s] ease-out group-hover:scale-[1.04]"
          />
        </Link>
        <span className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1 sm:left-3 sm:top-3">
          {soldOut && (
            <span className="bg-ink px-2 py-1 text-[9px] font-medium uppercase tracking-[0.18em] text-cream sm:text-[10px]">
              Sold out
            </span>
          )}
          {!soldOut && discount > 0 && (
            <span className="bg-cream px-2 py-1 text-[9px] font-medium uppercase tracking-[0.18em] text-wine sm:text-[10px]">
              −{discount}%
            </span>
          )}
          {isPack && (
            <span className="bg-cream px-2 py-1 text-[9px] font-medium uppercase tracking-[0.18em] text-ink sm:text-[10px]">
              Value pack
            </span>
          )}
        </span>
        <div className="absolute right-1.5 top-1.5 z-10 sm:right-2 sm:top-2">
          <FavouriteButton
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              image: product.image,
              priceCents: product.priceCents,
            }}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col pt-3 sm:pt-4">
        {product.style && (
          <p className="text-[9.5px] uppercase tracking-[0.22em] text-ink-soft sm:text-[10px]">{product.style}</p>
        )}
        <Link href={href} className="mt-1">
          <h3 className="line-clamp-2 font-serif text-[15px] leading-snug transition group-hover:text-gold sm:text-[17px]">
            {product.name}
          </h3>
        </Link>

        {avgRating !== null && (
          <span className="mt-1.5 flex items-center gap-1.5 text-[11px] text-ink-soft">
            <StarRating value={avgRating} size={11} />
            {avgRating.toFixed(1)} ({reviewCount})
          </span>
        )}

        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[13px] tracking-wide sm:text-sm">{formatPrice(product.priceCents)}</span>
          {discount > 0 && (
            <span className="text-[11px] text-ink-soft line-through sm:text-xs">
              {formatPrice(product.compareAtCents!)}
            </span>
          )}
        </div>

        {/* Colour: tap to choose (hover previews the photo) */}
        {colors.length > 1 && (
          <div
            className="mt-2.5 flex flex-wrap items-center gap-2"
            role="group"
            aria-label={`Colour: ${color.name}`}
            onMouseLeave={() => setPreviewIdx(null)}
          >
            {colors.slice(0, MAX_SWATCHES).map((c, i) => {
              const out = colorSoldOut(sizes, outSet, c.name);
              return (
                <button
                  key={c.name}
                  type="button"
                  title={out ? `${c.name} (sold out)` : c.name}
                  aria-label={out ? `${c.name}, sold out` : c.name}
                  aria-pressed={i === colorIdx}
                  onClick={() => pickColor(i)}
                  onMouseEnter={() => setPreviewIdx(i)}
                  onFocus={() => setPreviewIdx(i)}
                  onBlur={() => setPreviewIdx(null)}
                  className={`h-4 w-4 rounded-full border border-ink/15 transition sm:h-[18px] sm:w-[18px] ${
                    out ? "slash slash-swatch opacity-70" : ""
                  } ${i === colorIdx ? "ring-1 ring-ink ring-offset-2 ring-offset-cream" : "hover:scale-110"}`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}
            {colors.length > MAX_SWATCHES && (
              <span className="text-[11px] text-ink-soft">+{colors.length - MAX_SWATCHES}</span>
            )}
          </div>
        )}
        {lowStock && <p className="mt-1.5 text-[11px] text-wine">Only {product.stock} left</p>}

        {/* Size + quantity + add — right on the card */}
        <div className="mt-auto pt-3">
          {!soldOut && (
            <div className="flex items-stretch gap-1.5">
              {needsSize ? (
                <div className="relative min-w-0 flex-1">
                  <label htmlFor={selectId} className="sr-only">
                    Size for {product.name}
                  </label>
                  <select
                    id={selectId}
                    ref={sizeRef}
                    value={size}
                    onChange={(e) => {
                      setSize(e.target.value);
                      setSizeError(false);
                    }}
                    aria-invalid={sizeError}
                    className={`h-9 w-full cursor-pointer appearance-none rounded-[2px] border bg-surface pl-2 pr-6 text-[12px] tabular-nums text-ink outline-none transition focus:border-ink/60 sm:pl-3 sm:text-[13px] ${
                      sizeError ? "border-wine" : "border-parchment hover:border-ink/40"
                    }`}
                  >
                    <option value="">Size</option>
                    {sizes.map((s) => (
                      <option key={s} value={s} disabled={isOut(s)}>
                        {isOut(s) ? `${s} · sold out` : s}
                      </option>
                    ))}
                  </select>
                  <svg
                    width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
                    className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-ink-soft"
                    aria-hidden="true"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </div>
              ) : (
                <span className="flex min-w-0 flex-1 items-center text-[10px] uppercase tracking-[0.18em] text-ink-soft">
                  One size
                </span>
              )}
              <div
                className="flex h-9 shrink-0 items-center rounded-[2px] border border-parchment bg-surface"
                role="group"
                aria-label={`Quantity for ${product.name}`}
              >
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                  aria-label="Decrease quantity"
                  className="flex h-full w-7 items-center justify-center text-ink-soft transition hover:text-ink disabled:opacity-30 sm:w-8"
                >
                  −
                </button>
                <span className="w-5 text-center text-[12px] tabular-nums sm:w-6 sm:text-[13px]" aria-live="polite">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                  disabled={qty >= maxQty}
                  aria-label="Increase quantity"
                  className="flex h-full w-7 items-center justify-center text-ink-soft transition hover:text-ink disabled:opacity-30 sm:w-8"
                >
                  +
                </button>
              </div>
            </div>
          )}
          {sizeError && (
            <p className="mt-1 text-[11px] text-wine" role="alert">
              Please choose a size
            </p>
          )}
          <button
            type="button"
            disabled={soldOut || colorOut}
            onClick={add}
            className={`mt-1.5 h-10 w-full rounded-[2px] text-[10px] font-medium uppercase tracking-[0.2em] transition active:scale-[0.99] sm:text-[11px] ${
              added ? "bg-gold text-cream" : "bg-ink text-cream hover:bg-gold"
            } disabled:cursor-not-allowed disabled:bg-ink/30`}
          >
            {soldOut ? "Sold out" : colorOut ? "Colour sold out" : added ? "Added to bag ✓" : "Add to bag"}
          </button>
        </div>
      </div>
    </article>
  );
}
