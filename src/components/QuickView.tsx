"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCart } from "./CartProvider";
import { formatPrice } from "@/lib/format";
import { colorsFor, discountPercent, sizesFor, soldOutSet } from "@/lib/catalog";
import { chartKind } from "@/lib/size-charts";
import { trackShopEvent } from "@/lib/track";
import type { ProductCardData } from "./ProductCard";
import ProductGallery from "./ProductGallery";
import SizeGuideDialog from "./SizeGuideDialog";
import StarRating from "./StarRating";
import { ColorPicker, SizePicker, useVariantPicker } from "./VariantPicker";

const MAX_QTY = 10;

/**
 * Product-card "Quick view": photos, colour, size (band + cup for bras) and
 * Add to bag in a window over the page, built from the card's own data (no
 * extra request). A bottom sheet on phones, a centred window on desktop.
 * Mounted only while open; closing (✕, Esc, backdrop, or adding) unmounts it.
 */
export default function QuickView({
  product,
  initialColor,
  onClose,
}: {
  product: ProductCardData;
  initialColor?: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { addItem } = useCart();
  const [data] = useState(() => ({
    colors: colorsFor(product).filter((c) => c.name),
    images: colorsFor(product)[0].images,
    sizes: sizesFor(product),
    soldOut: [...soldOutSet(product.soldOut)],
    stock: product.stock,
  }));
  const v = useVariantPicker(data, initialColor);
  const [qty, setQty] = useState(1);

  const discount = discountPercent(product.priceCents, product.compareAtCents);
  const maxQty = Math.max(1, Math.min(MAX_QTY, product.stock));
  const reviewCount = product.reviews?.length ?? 0;
  const avgRating = reviewCount > 0 ? product.reviews!.reduce((s, r) => s + r.rating, 0) / reviewCount : null;
  const href = `/product/${product.slug}${v.colorName ? `?color=${encodeURIComponent(v.colorName)}` : ""}`;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    // Focus the window itself (not the ✕), so no focus ring shows on open;
    // Tab still reaches the ✕ first.
    dialog.focus();
    // Keep the page behind from scrolling while the window is open.
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, []);

  useEffect(() => {
    trackShopEvent("ViewContent", {
      items: [{ id: product.id, name: product.name, priceCents: product.priceCents, quantity: 1 }],
      valueCents: product.priceCents,
    });
  }, [product.id, product.name, product.priceCents]);

  function add() {
    if (v.soldOut || v.thisColorOut || !v.requireSize()) return;
    addItem(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        image: v.color?.image || product.image,
        size: v.size,
        color: v.colorName,
      },
      qty
    );
    // The bag drawer slides open on add; close this window so it shows.
    ref.current?.close();
  }

  return createPortal(
    <dialog
      ref={ref}
      aria-label={`Quick view: ${product.name}`}
      tabIndex={-1}
      // Inline: the global :focus-visible outline is unlayered and beats utilities.
      style={{ outline: "none" }}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      className="mx-0 mb-0 mt-auto max-h-[92vh]w-full max-w-none overflow-y-auto rounded-t-2xl bg-cream p-0 text-ink shadow-2xl backdrop:bg-ink/55 backdrop:backdrop-blur-sm md:m-auto md:w-[min(940px,94vw)] md:rounded-[3px]"
    >
      <button
        type="button"
        onClick={() => ref.current?.close()}
        aria-label="Close quick view"
        className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-cream/90 text-ink shadow-sm transition hover:bg-ink hover:text-cream"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <div className="grid md:grid-cols-2">
        <div className="min-w-0 p-3 md:p-5">
          <ProductGallery
            compact
            name={product.name}
            image={product.image}
            images={data.colors.length ? [] : data.images}
            colors={data.colors}
            colorIdx={v.colorIdx}
            onPickColor={v.pickColor}
            badge={
              v.soldOut ? (
                <span className="absolute left-3 top-3 bg-ink px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-cream">
                  Sold out
                </span>
              ) : discount > 0 ? (
                <span className="absolute left-3 top-3 bg-cream px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-wine">
                  {discount}% off
                </span>
              ) : null
            }
          />
        </div>

        <div className="flex flex-col px-5 pb-0 pt-1 md:py-7 md:pl-2 md:pr-7">
          {product.style && (
            <p className="text-[10px] uppercase tracking-[0.22em] text-ink-soft">{product.style}</p>
          )}
          <h2 className="mt-1 pr-8 font-serif text-2xl leading-tight">{product.name}</h2>
          {product.tagline && <p className="mt-1 text-sm text-ink-soft">{product.tagline}</p>}
          {avgRating !== null && (
            <p className="mt-2 flex items-center gap-2 text-xs text-ink-soft">
              <StarRating value={avgRating} size={12} />
              {avgRating.toFixed(1)} · {reviewCount} review{reviewCount === 1 ? "" : "s"}
            </p>
          )}

          <p className="mt-3 flex flex-wrap items-baseline gap-x-3">
            <span className="text-xl font-semibold">{formatPrice(product.priceCents)}</span>
            {discount > 0 && (
              <>
                <span className="text-ink-soft line-through">{formatPrice(product.compareAtCents!)}</span>
                <span className="text-sm font-medium text-wine">
                  You save {formatPrice(product.compareAtCents! - product.priceCents)}
                </span>
              </>
            )}
          </p>

          <div className="mt-5 empty:hidden">
            <ColorPicker v={v} />
          </div>
          <div className="mt-5 empty:hidden">
            <SizePicker v={v} guide={<SizeGuideDialog kind={chartKind(data.sizes)} />} />
          </div>
          {!v.soldOut && product.stock <= 5 && (
            <p className="mt-4 text-sm font-medium text-wine">Hurry, only {product.stock} left.</p>
          )}

          {/* Stays in view at the bottom of the sheet on phones. */}
          <div className="sticky bottom-0 -mx-5 mt-5 border-t border-parchment bg-cream/95 px-5 py-3 backdrop-blur md:static md:mx-0 md:mt-6 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
            {v.soldOut ? (
              <button type="button" disabled className="btn-primary w-full">
                Sold out
              </button>
            ) : (
              <div className="flex items-stretch gap-2.5">
                <div className="flex items-center rounded-[2px] border border-parchment bg-surface" role="group" aria-label="Quantity">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    disabled={qty <= 1}
                    aria-label="Decrease quantity"
                    className="px-3.5 py-2 text-lg leading-none transition hover:text-gold disabled:opacity-30"
                  >
                    −
                  </button>
                  <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                    disabled={qty >= maxQty}
                    aria-label="Increase quantity"
                    className="px-3.5 py-2 text-lg leading-none transition hover:text-gold disabled:opacity-30"
                  >
                    +
                  </button>
                </div>
                <button type="button" onClick={add} disabled={v.thisColorOut} className="btn-primary flex-1 !px-4">
                  {v.thisColorOut ? `Sold out in ${v.colorName}` : "Add to bag"}
                </button>
              </div>
            )}
            <Link
              href={href}
              onClick={() => ref.current?.close()}
              className="mt-3 block text-center text-xs font-medium uppercase tracking-[0.18em] text-gold-dark underline-offset-4 hover:underline md:text-left"
            >
              View full details →
            </Link>
          </div>
        </div>
      </div>
    </dialog>,
    document.body
  );
}
