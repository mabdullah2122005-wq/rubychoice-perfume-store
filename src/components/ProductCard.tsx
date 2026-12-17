"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { formatPrice } from "@/lib/format";
import {
  colorSoldOut,
  colorsFor,
  discountPercent,
  firstAvailableColor,
  hoverPhoto,
  sizesFor,
  soldOutSet,
  tagsFor,
} from "@/lib/catalog";
import { useCart } from "./CartProvider";
import FavouriteButton from "./FavouriteButton";
import PhotoMark from "./PhotoMark";
import QuickView from "./QuickView";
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
 * one), name, price, colour swatches, then "Add to bag" + a Quick view (eye)
 * button. Add to bag puts a one-size product straight in the bag (in the
 * colour picked on the card); anything with sizes opens QuickView so the
 * shopper picks a size first. Sold-out products get "Notify me" instead.
 */
export default function ProductCard({
  product,
  priority = false,
}: {
  product: ProductCardData;
  priority?: boolean;
}) {
  const colors = colorsFor(product);
  const sizes = sizesFor(product);
  const outSet = soldOutSet(product.soldOut);

  const [colorIdx, setColorIdx] = useState(() => firstAvailableColor(colors, sizes, outSet));
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const [quickView, setQuickView] = useState(false);
  const { addItem } = useCart();

  const color = colors[colorIdx] ?? colors[0];
  const shown = colors[previewIdx ?? colorIdx] ?? color;
  const image = shown.image || product.image;
  // Second photo for the hover fade (not while a swatch is being previewed).
  const altImage = previewIdx === null ? hoverPhoto(colors, colorIdx, product.image) : null;
  const soldOut = product.stock <= 0 || colors.every((c) => colorSoldOut(sizes, outSet, c.name));
  const lowStock = !soldOut && product.stock <= 5;
  const discount = discountPercent(product.priceCents, product.compareAtCents);
  const isPack = tagsFor(product).includes("value-pack");
  const reviewCount = product.reviews?.length ?? 0;
  const avgRating =
    reviewCount > 0 ? product.reviews!.reduce((s, r) => s + r.rating, 0) / reviewCount : null;
  const href = `/product/${product.slug}${color.name ? `?color=${encodeURIComponent(color.name)}` : ""}`;
  // Only a product with a single size can go straight in the bag; with more
  // sizes the shopper has to choose, so the quick view opens instead.
  const directAdd = sizes.length === 1 && !colorSoldOut(sizes, outSet, color.name);

  function addToBag() {
    if (!directAdd) {
      setQuickView(true);
      return;
    }
    addItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      priceCents: product.priceCents,
      image: color.image || product.image,
      size: sizes[0],
      color: color.name,
    });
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
                  onClick={() => setColorIdx(i)}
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

        {/* Add to bag (one size: straight in; sizes: quick view to choose) + quick view */}
        <div className="mt-auto flex gap-1.5 pt-3">
          {soldOut ? (
            <Link
              href={href}
              aria-label={`${product.name} is sold out: get notified when it's back`}
              className="flex h-10 min-w-0 flex-1 items-center justify-center rounded-[2px] border border-ink/25 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-soft transition hover:border-ink hover:text-ink sm:text-[11px] sm:tracking-[0.2em]"
            >
              Notify me
            </Link>
          ) : (
            <button
              type="button"
              onClick={addToBag}
              aria-haspopup={directAdd ? undefined : "dialog"}
              aria-label={directAdd ? `Add ${product.name} to bag` : `Add to bag: choose a size for ${product.name}`}
              className="flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-[2px] bg-ink text-[10px] font-medium uppercase tracking-[0.14em] text-cream transition hover:bg-wine active:scale-[0.98] sm:text-[11px] sm:tracking-[0.2em]"
            >
              <svg className="hidden shrink-0 sm:block" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8z" />
                <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
              </svg>
              <span className="truncate">Add to bag</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setQuickView(true)}
            aria-haspopup="dialog"
            aria-label={`Quick view: ${product.name}`}
            title="Quick view"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-ink/25 text-ink transition hover:border-ink hover:bg-ink hover:text-cream active:scale-[0.98]"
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
