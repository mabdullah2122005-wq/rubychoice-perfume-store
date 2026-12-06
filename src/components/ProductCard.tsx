"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { colorsFor, discountPercent, sizesFor, tagsFor, ONE_SIZE } from "@/lib/catalog";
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
  /** Pass `reviews: { select: { rating: true } }` from the query to show stars. */
  reviews?: { rating: number }[];
};

const MAX_SWATCHES = 5;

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
  const [colorIdx, setColorIdx] = useState(0);
  const [picking, setPicking] = useState(false);
  const [added, setAdded] = useState<string | null>(null);

  const color = colors[colorIdx] ?? colors[0];
  const image = color.image || product.image;
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= 5;
  const discount = discountPercent(product.priceCents, product.compareAtCents);
  const isPack = tagsFor(product).includes("value-pack");
  const reviewCount = product.reviews?.length ?? 0;
  const avgRating =
    reviewCount > 0 ? product.reviews!.reduce((s, r) => s + r.rating, 0) / reviewCount : null;
  const href = `/product/${product.slug}${color.name ? `?color=${encodeURIComponent(color.name)}` : ""}`;

  function add(size: string) {
    if (soldOut) return;
    addItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      priceCents: product.priceCents,
      image,
      size,
      color: color.name,
    });
    setPicking(false);
    setAdded(size);
    setTimeout(() => setAdded(null), 1600);
  }

  return (
    <article className="group card-panel relative flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/10">
      <div className="absolute right-2 top-2 z-10">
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
      <Link href={href} className="relative block aspect-[4/5] overflow-hidden bg-cream-dark">
        <Image
          src={image}
          alt={`${product.name}${color.name ? ` in ${color.name}` : ""}`}
          fill
          preload={priority}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
          className="object-cover transition duration-700 group-hover:scale-[1.04]"
        />
        <span className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {soldOut && (
            <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cream">
              Sold out
            </span>
          )}
          {!soldOut && discount > 0 && (
            <span className="rounded-full bg-wine px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cream">
              {discount}% off
            </span>
          )}
          {isPack && (
            <span className="rounded-full bg-cream/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold-dark shadow-sm">
              Value pack
            </span>
          )}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {product.style && (
          <p className="text-[10px] font-medium uppercase tracking-wider text-gold sm:text-[11px]">
            {product.style}
          </p>
        )}
        <Link href={href} className="mt-1">
          <h3 className="line-clamp-2 text-sm font-medium leading-snug transition group-hover:text-gold-dark sm:text-base">
            {product.name}
          </h3>
        </Link>

        {avgRating !== null && (
          <span className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-soft">
            <StarRating value={avgRating} size={12} />
            {avgRating.toFixed(1)} ({reviewCount})
          </span>
        )}

        {/* Colour swatches — switch the photo */}
        {colors.length > 1 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Colour">
            {colors.slice(0, MAX_SWATCHES).map((c, i) => (
              <button
                key={c.name}
                type="button"
                title={c.name}
                aria-label={c.name}
                aria-pressed={i === colorIdx}
                onClick={() => setColorIdx(i)}
                onMouseEnter={() => setColorIdx(i)}
                className={`h-5 w-5 rounded-full border transition ${
                  i === colorIdx ? "ring-2 ring-gold ring-offset-2 ring-offset-surface" : "border-ink/15 hover:scale-110"
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
            {colors.length > MAX_SWATCHES && (
              <span className="text-[11px] text-ink-soft">+{colors.length - MAX_SWATCHES}</span>
            )}
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-3">
          <span className="text-sm font-semibold sm:text-base">{formatPrice(product.priceCents)}</span>
          {discount > 0 && (
            <span className="text-xs text-ink-soft line-through">{formatPrice(product.compareAtCents!)}</span>
          )}
        </div>
        {lowStock && <p className="mt-0.5 text-[11px] font-medium text-wine">Only {product.stock} left</p>}

        {/* Quick add: one tap for One Size, otherwise pick a size in place */}
        {picking ? (
          <div className="mt-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-wider text-ink-soft">Select size</span>
              <button type="button" onClick={() => setPicking(false)} className="text-[11px] text-ink-soft hover:text-ink" aria-label="Close size picker">
                ✕
              </button>
            </div>
            <div className="flex flex-wrap gap-1" role="group" aria-label={`Sizes for ${product.name}`}>
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => add(s)}
                  className="min-w-9 rounded-md border border-parchment px-1.5 py-1 text-[11px] font-medium tabular-nums transition hover:border-gold hover:bg-gold hover:text-cream"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={soldOut}
            onClick={() => (sizes.length === 1 && sizes[0] === ONE_SIZE ? add(ONE_SIZE) : setPicking(true))}
            className={`mt-2.5 w-full rounded-full border py-2 text-[11px] font-semibold uppercase tracking-wider transition active:scale-[0.98] sm:py-2.5 ${
              added
                ? "border-gold bg-gold text-cream"
                : "border-gold/40 text-gold-dark hover:border-gold hover:bg-gold hover:text-cream"
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {soldOut ? "Sold out" : added ? `Added ${added === ONE_SIZE ? "" : added} ✓` : "Quick add"}
          </button>
        )}
      </div>
    </article>
  );
}
