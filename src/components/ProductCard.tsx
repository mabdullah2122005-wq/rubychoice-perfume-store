"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import { colorSoldOut, colorsFor, discountPercent, hoverPhoto, sizesFor, soldOutSet, tagsFor } from "@/lib/catalog";
import { useCart } from "./CartProvider";
import FavouriteButton from "./FavouriteButton";
import PhotoMark from "./PhotoMark";
import QuickView from "./QuickView";
import SoldOutTag from "./SoldOutTag";
import { SizeChips, useVariantPicker } from "./VariantPicker";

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
  /** "size|colour" keys with no stock left (lib/catalog.ts). */
  soldOut?: unknown;
  /** Extra photos of a product without colours. */
  images?: unknown;
  /** Pass `reviews: { select: { rating: true } }` from the query to show stars. */
  reviews?: { rating: number }[];
};

const MAX_SWATCHES = 5;

/**
 * Shop card: photo (fades to a second photo on hover where the product has
 * one), name, price, colour swatches, sizes, then "Add to bag" + a Quick view
 * (eye) button. Add to bag always puts the piece in the bag, in the colour and
 * size picked on the card. Tapped before a size is chosen, it asks for one on
 * the card itself, and the size tapped next goes straight in the bag (we never
 * guess a size: that only means exchanges). Sold-out products show a ribbon on
 * the photo and "Notify me".
 *
 * Every card has the same lines (name, price, colour, size, buttons), also with
 * one colour or "Free Size", and a long name is cut with "…", so cards side by
 * side line up without empty gaps.
 * Pieces left are not shown here, only on the product page and quick view.
 */
export default function ProductCard({
  product,
  priority = false,
}: {
  product: ProductCardData;
  priority?: boolean;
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
  const v = useVariantPicker(picker);
  const { colors, sizes, colorIdx, soldOut, thisColorOut } = v;

  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const [quickView, setQuickView] = useState(false);
  /** Add to bag was tapped with no size yet: the next size tapped is added. */
  const [asking, setAsking] = useState(false);
  const [added, setAdded] = useState(false);
  const addedTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(addedTimer.current), []);
  const { addItem } = useCart();

  const color = colors[colorIdx] ?? colors[0];
  const shown = colors[previewIdx ?? colorIdx] ?? color;
  const image = shown.image || product.image;
  // Second photo for the hover fade (not while a swatch is being previewed).
  const altImage = previewIdx === null ? hoverPhoto(colors, colorIdx, product.image) : null;
  const discount = discountPercent(product.priceCents, product.compareAtCents);
  const isPack = tagsFor(product).includes("value-pack");
  const reviewCount = product.reviews?.length ?? 0;
  const avgRating =
    reviewCount > 0 ? product.reviews!.reduce((s, r) => s + r.rating, 0) / reviewCount : null;
  // The plain address, which the product page opens in this same first colour;
  // ?color= only once the shopper picks another one. Search engines should meet
  // one address per product, the one in the sitemap.
  const [firstIdx] = useState(colorIdx);
  const href = `/product/${product.slug}${color.name && colorIdx !== firstIdx ? `?color=${encodeURIComponent(color.name)}` : ""}`;

  function putInBag(size: string) {
    addItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      priceCents: product.priceCents,
      image: color.image || product.image,
      size,
      color: color.name,
    });
    setAsking(false);
    setAdded(true);
    window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setAdded(false), 1800);
  }

  function addToBag() {
    if (soldOut || thisColorOut) return;
    if (v.sizeReady) putInBag(v.size);
    else setAsking(true);
  }

  return (
    <article className="group relative flex h-full flex-col">
      <div data-photo className="group/media relative aspect-[4/5] overflow-hidden bg-cream-dark">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
          <Image
            src={image}
            alt={`${product.name}${shown.name ? ` in ${shown.name}` : ""}`}
            fill
            preload={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px"
            className="object-cover transition duration-[1.2s] ease-out group-hover/media:scale-[1.04]"
          />
          {/* Only on devices that can hover, so phones never download it. */}
          {altImage && (
            <span className="absolute inset-0 hidden opacity-0 transition-opacity duration-500 ease-out group-hover/media:opacity-100 [@media(hover:hover)]:block">
              <Image
                src={altImage}
                alt=""
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px"
                className="object-cover transition duration-[1.2s] ease-out group-hover/media:scale-[1.04]"
              />
            </span>
          )}
        </Link>
        <PhotoMark />
        <span className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1 sm:left-3 sm:top-3">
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
        {(soldOut || thisColorOut) && <SoldOutTag />}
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
          <h3
            title={product.name}
            className="truncate font-serif text-[14px] leading-snug tracking-[-0.01em] transition group-hover:text-gold sm:text-[17px] sm:tracking-normal"
          >
            {product.name}
          </h3>
        </Link>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[15px] tracking-wide sm:text-base">{formatPrice(product.priceCents)}</span>
          {discount > 0 && (
            <span className="text-[11px] text-ink-soft line-through sm:text-xs">
              {formatPrice(product.compareAtCents!)}
            </span>
          )}
          {avgRating !== null && (
            <span
              className="ml-auto text-[11px] text-ink-soft"
              role="img"
              aria-label={`Rated ${avgRating.toFixed(1)} out of 5, ${reviewCount} review${reviewCount === 1 ? "" : "s"}`}
            >
              <span className="text-gold">★</span> {avgRating.toFixed(1)} ({reviewCount})
            </span>
          )}
        </div>

        {/* Colour: tap to choose (hover previews the photo). A single colour is named.
            The 3px on the left is room for the ring, which a Carousel would cut off. */}
        {colors.length === 1 && color.name && (
          <p className="mt-2.5 flex h-[18px] items-center gap-2 pl-[3px] text-[11px] text-ink-soft">
            <span
              className="h-4 w-4 shrink-0 rounded-full border border-ink/15 sm:h-[18px] sm:w-[18px]"
              style={{ backgroundColor: color.hex }}
              aria-hidden="true"
            />
            <span className="truncate">{color.name}</span>
          </p>
        )}
        {colors.length > 1 && (
          <div
            className="mt-2.5 flex min-h-[18px] flex-wrap items-center gap-1.5 pl-[3px] min-[360px]:gap-2"
            role="group"
            aria-label={`Colour: ${color.name}`}
            onMouseLeave={() => setPreviewIdx(null)}
          >
            {colors.slice(0, MAX_SWATCHES).map((c, i) => {
              const out = colorSoldOut(sizes, v.soldSet, c.name);
              return (
                <button
                  key={c.name}
                  type="button"
                  title={out ? `${c.name} (sold out)` : c.name}
                  aria-label={out ? `${c.name}, sold out` : c.name}
                  aria-pressed={i === colorIdx}
                  onClick={() => v.pickColor(i)}
                  onMouseEnter={() => setPreviewIdx(i)}
                  onFocus={() => setPreviewIdx(i)}
                  onBlur={() => setPreviewIdx(null)}
                  className={`relative h-4 w-4 rounded-full border border-ink/15 transition before:absolute before:-inset-[5px] before:content-[''] sm:h-[18px] sm:w-[18px] ${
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

        {/* Sizes: tap to choose (bras: band, then cup) */}
        <div className="mt-2.5">
          <SizeChips
            v={v}
            productName={product.name}
            asking={asking}
            onPick={(size) => {
              if (asking && size) putInBag(size);
            }}
          />
        </div>

        {/* Add to bag (never opens a window) + quick view */}
        <div className="mt-auto flex gap-1.5 pt-3">
          {soldOut ? (
            <Link
              href={href}
              aria-label={`${product.name} is sold out: get notified when it's back`}
              className="flex h-11 min-w-0 flex-1 items-center justify-center rounded-[2px] border border-ink/25 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-soft transition hover:border-ink hover:text-ink sm:text-[11px] sm:tracking-[0.2em]"
            >
              Notify me
            </Link>
          ) : (
            <button
              type="button"
              onClick={addToBag}
              disabled={thisColorOut}
              aria-label={thisColorOut ? `${product.name} is sold out in ${color.name}` : `Add ${product.name} to bag`}
              className="flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-[2px] bg-ink px-1 text-[10px] font-medium uppercase tracking-[0.14em] text-cream transition enabled:hover:bg-wine enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-ink/25 sm:text-[11px] sm:tracking-[0.2em]"
            >
              <svg className="hidden shrink-0 sm:block" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8z" />
                <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
              </svg>
              <span className="truncate" aria-live="polite">
                {thisColorOut ? "Sold out" : added ? "Added ✓" : asking && !v.sizeReady ? "Choose a size" : "Add to bag"}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setQuickView(true)}
            aria-haspopup="dialog"
            aria-label={`Quick view: ${product.name}`}
            title="Quick view"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border border-ink/25 text-ink transition hover:border-ink hover:bg-ink hover:text-cream active:scale-[0.98]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>
      </div>

      {quickView && <QuickView product={product} initialColor={color.name} onClose={() => setQuickView(false)} />}
    </article>
  );
}
