"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import {
  braGrid,
  colorSoldOut,
  discountPercent,
  firstAvailableColor,
  ONE_SIZE,
  variantKey,
  variantLabel,
  type ColorOption,
} from "@/lib/catalog";
import { site } from "@/lib/site";
import { useCart } from "./CartProvider";
import { trackShopEvent } from "@/lib/track";
import FavouriteButton from "./FavouriteButton";
import BackInStockForm from "./BackInStockForm";
import SizeGuideDialog from "./SizeGuideDialog";

export type PurchaseProduct = {
  id: string;
  slug: string;
  name: string;
  image: string;
  stock: number;
  priceCents: number;
  compareAtCents: number | null;
  colors: ColorOption[];
  sizes: string[];
  /** "size|colour" keys staff marked sold out. */
  soldOut: string[];
  chart: "bra" | "letter" | "none";
};

/** Size button: dark when picked, crossed out when it can't be bought. */
function sizeButtonClass(selected: boolean, unavailable: boolean, error: boolean): string {
  const base = "min-w-12 rounded-[2px] border px-3 py-2.5 text-sm font-medium tabular-nums transition";
  if (unavailable) return `${base} slash cursor-not-allowed border-parchment bg-cream-dark/50 text-ink-soft/70`;
  if (selected) return `${base} border-ink bg-ink text-cream`;
  return `${base} ${error ? "border-wine/50 hover:border-ink" : "border-parchment hover:border-ink/60"}`;
}

/**
 * Product page purchase area: colour-aware gallery (left) + buy box (right),
 * sharing one colour selection. Server-rendered heading/details are passed in
 * as `header` and `children` so they stay in the initial HTML for SEO.
 */
export default function ProductPurchase({
  product,
  initialColor,
  header,
  children,
}: {
  product: PurchaseProduct;
  initialColor?: string;
  header: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { addItem } = useCart();
  const soldSet = useMemo(() => new Set(product.soldOut), [product.soldOut]);
  // Bras with sizes like "34C" get two rows: band, then cup.
  const grid = useMemo(() => braGrid(product.sizes), [product.sizes]);

  const linkedIdx = product.colors.findIndex((c) => c.name === initialColor);
  const [colorIdx, setColorIdx] = useState(
    linkedIdx >= 0 ? linkedIdx : firstAvailableColor(product.colors, product.sizes, soldSet)
  );
  const onlyOneSize = product.sizes.length === 1;
  const [flatSize, setFlatSize] = useState<string>(onlyOneSize ? product.sizes[0] : "");
  const [band, setBand] = useState("");
  const [cup, setCup] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [added, setAdded] = useState(false);
  const [showSticky, setShowSticky] = useState(false);
  const buyRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef<HTMLDivElement>(null);

  const color = product.colors[colorIdx] ?? product.colors[0];
  const colorName = color?.name ?? "";
  const image = color?.image || product.image;
  const discount = discountPercent(product.priceCents, product.compareAtCents);

  // ---- What can be bought (staff mark single size/colour pairs sold out) ----
  const isOut = (s: string, c = colorName) => soldSet.has(variantKey(s, c));
  const canBuy = (s: string | undefined, c = colorName): s is string => Boolean(s) && !isOut(s!, c);
  const colorNames = product.colors.length ? product.colors.map((c) => c.name) : [""];
  const everythingOut = colorNames.every((c) => colorSoldOut(product.sizes, soldSet, c));
  const soldOut = product.stock <= 0 || everythingOut;
  const thisColorOut = !soldOut && colorSoldOut(product.sizes, soldSet, colorName);
  const bandOk = (b: string, c = colorName) => grid!.cups.some((x) => canBuy(grid!.sizeFor(b, x), c));
  const cupOk = (x: string) =>
    band ? canBuy(grid!.sizeFor(band, x)) : grid!.bands.some((b) => canBuy(grid!.sizeFor(b, x)));

  const size = grid ? (band && cup ? (grid.sizeFor(band, cup) ?? "") : "") : flatSize;
  const sizeReady = Boolean(size) && !isOut(size);
  const hasCrossed = grid
    ? grid.bands.some((b) => !bandOk(b)) || grid.cups.some((x) => !cupOk(x))
    : product.sizes.some((s) => isOut(s));

  function pickColor(i: number) {
    setColorIdx(i);
    const next = product.colors[i]?.name ?? "";
    // Drop a size choice that is sold out in the new colour.
    if (grid) {
      if (band && !bandOk(band, next)) {
        setBand("");
        setCup("");
      } else if (band && cup && !canBuy(grid.sizeFor(band, cup), next)) setCup("");
    } else if (flatSize && !onlyOneSize && isOut(flatSize, next)) setFlatSize("");
  }

  function pickBand(b: string) {
    setBand(b);
    if (cup && !canBuy(grid!.sizeFor(b, cup))) setCup("");
    setSizeError(false);
  }

  // Product view for the ad pixels (no-op when none are set up).
  useEffect(() => {
    const t = setTimeout(
      () => trackShopEvent("ViewContent", { items: [{ id: product.id, name: product.name, priceCents: product.priceCents, quantity: 1 }], valueCents: product.priceCents }),
      1200
    );
    return () => clearTimeout(t);
  }, [product.id, product.name, product.priceCents]);

  // Sticky mobile "Add to bag" bar once the main button scrolls away.
  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  function requireSize(): boolean {
    if (sizeReady) return true;
    setSizeError(true);
    sizeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }

  function add(goToCheckout = false) {
    if (soldOut || thisColorOut || !requireSize()) return;
    addItem(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        image,
        size,
        color: color?.name ?? "",
      },
      quantity
    );
    if (goToCheckout) {
      router.push("/checkout");
      return;
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  }

  const variant = variantLabel(color?.name ?? "", size || "");
  const waText = `Assalam o Alaikum! I'd like to order ${product.name}${variant ? ` (${variant})` : ""} — ${site.url}/product/${product.slug}`;

  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-10">
      {/* Gallery */}
      <div className="md:sticky md:top-32 md:self-start">
        <div className="relative aspect-[4/5] overflow-hidden bg-cream-dark">
          <Image
            key={image}
            src={image}
            alt={`${product.name}${color?.name ? ` in ${color.name}` : ""}`}
            fill
            preload
            sizes="(max-width: 768px) 92vw, 560px"
            className="animate-fade-in object-cover"
          />
          {discount > 0 && !soldOut && (
            <span className="absolute left-4 top-4 bg-cream px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-wine">
              {discount}% off
            </span>
          )}
        </div>
        {product.colors.length > 1 && (
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto" role="group" aria-label="Colour previews">
            {product.colors.map((c, i) => (
              <button
                key={c.name}
                type="button"
                onClick={() => pickColor(i)}
                aria-label={`Show ${c.name}`}
                aria-pressed={i === colorIdx}
                className={`relative aspect-[4/5] w-16 shrink-0 overflow-hidden border transition sm:w-20 ${
                  i === colorIdx ? "border-ink" : "border-transparent opacity-80 hover:opacity-100"
                }`}
              >
                <Image src={c.image || product.image} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Buy box */}
      <div>
        {header}

        <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-2xl font-semibold">{formatPrice(product.priceCents)}</span>
          {discount > 0 && (
            <>
              <span className="text-lg text-ink-soft line-through">{formatPrice(product.compareAtCents!)}</span>
              <span className="text-sm font-medium text-wine">
                You save {formatPrice(product.compareAtCents! - product.priceCents)}
              </span>
            </>
          )}
        </p>
        <p className="mt-1 text-xs text-ink-soft">
          Cash on Delivery available · Free delivery over {formatPrice(site.freeShippingThresholdCents)}
        </p>

        {/* Colour */}
        {product.colors.length > 0 && color?.name && (
          <div className="mt-6">
            <p className="mb-2 text-sm">
              <span className="text-ink-soft">Colour:</span> <span className="font-medium">{color.name}</span>
              {thisColorOut && <span className="text-wine"> · Sold out</span>}
            </p>
            <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Colour">
              {product.colors.map((c, i) => {
                const out = colorSoldOut(product.sizes, soldSet, c.name);
                return (
                  <button
                    key={c.name}
                    type="button"
                    role="radio"
                    aria-checked={i === colorIdx}
                    aria-label={out ? `${c.name}, sold out` : c.name}
                    title={out ? `${c.name} (sold out)` : c.name}
                    onClick={() => pickColor(i)}
                    className={`h-9 w-9 rounded-full border transition ${out ? "slash slash-swatch opacity-70" : ""} ${
                      i === colorIdx ? "ring-2 ring-gold ring-offset-2 ring-offset-cream" : "border-ink/15 hover:scale-110"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
            {thisColorOut && (
              <p className="mt-2 text-sm text-wine">Sold out in {color.name}. Please pick another colour.</p>
            )}
          </div>
        )}

        {/* Size: bras as band + cup, everything else as one row */}
        {!(onlyOneSize && product.sizes[0] === ONE_SIZE) && (
          <div className="mt-6" ref={sizeRef}>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm">
                <span className="text-ink-soft">Size:</span>{" "}
                <span className="font-medium">
                  {size || (grid ? (band ? `${band}, now pick a cup` : "Pick band and cup") : "Select your size")}
                </span>
              </p>
              <SizeGuideDialog kind={product.chart} />
            </div>

            {grid ? (
              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-ink-soft">Band (number)</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Band size">
                    {grid.bands.map((b) => {
                      const off = !bandOk(b);
                      return (
                        <button
                          key={b}
                          type="button"
                          role="radio"
                          aria-checked={band === b}
                          aria-label={off ? `Band ${b}, sold out` : `Band ${b}`}
                          title={off ? `${b} is sold out` : undefined}
                          disabled={off}
                          onClick={() => pickBand(b)}
                          className={sizeButtonClass(band === b, off, sizeError && !band)}
                        >
                          {b}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-ink-soft">Cup (letter)</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cup size">
                    {grid.cups.map((x) => {
                      const off = !cupOk(x);
                      const why = band && grid.sizeFor(band, x) ? `${band}${x} is sold out` : band ? `No ${x} cup in ${band}` : `${x} cup is sold out`;
                      return (
                        <button
                          key={x}
                          type="button"
                          role="radio"
                          aria-checked={cup === x}
                          aria-label={off ? `Cup ${x}, ${why}` : `Cup ${x}`}
                          title={off ? why : undefined}
                          disabled={off}
                          onClick={() => {
                            setCup(x);
                            setSizeError(false);
                          }}
                          className={sizeButtonClass(cup === x, off, sizeError && Boolean(band) && !cup)}
                        >
                          {x}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
                {product.sizes.map((s) => {
                  const off = isOut(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={flatSize === s}
                      aria-label={off ? `${s}, sold out` : s}
                      title={off ? `${s} is sold out` : undefined}
                      disabled={off}
                      onClick={() => {
                        setFlatSize(s);
                        setSizeError(false);
                      }}
                      className={sizeButtonClass(flatSize === s, off, sizeError)}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            )}

            {!soldOut && !thisColorOut && hasCrossed && (
              <p className="mt-2.5 flex items-center gap-2 text-xs text-ink-soft">
                <span className="slash inline-block h-4 w-6 rounded-[2px] border border-parchment bg-cream-dark/50 text-ink-soft/70" aria-hidden="true" />
                {grid ? "Crossed out = not available" : "Crossed out = sold out"}
              </p>
            )}
            {sizeError && (
              <p className="mt-2 text-sm text-wine" role="alert">
                {grid ? (band ? "Please pick your cup size." : "Please pick your band and cup size.") : "Please select your size."}
              </p>
            )}
          </div>
        )}

        {!soldOut && product.stock <= 5 && (
          <p className="mt-4 text-sm font-medium text-wine">Hurry, only {product.stock} left in stock.</p>
        )}

        {soldOut ? (
          <BackInStockForm slug={product.slug} />
        ) : (
          <div ref={buyRef} className="mt-6 space-y-3">
            <div className="flex items-stretch gap-3">
              <div className="flex items-center rounded-[2px] border border-parchment bg-surface">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-4 py-2 text-lg leading-none transition hover:text-gold"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="w-6 text-center text-sm" aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  className="px-4 py-2 text-lg leading-none transition hover:text-gold"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
              <button type="button" onClick={() => add()} disabled={thisColorOut} className="btn-primary flex-1 !px-4">
                {thisColorOut ? `Sold out in ${colorName}` : added ? "Added to bag ✓" : "Add to bag"}
              </button>
              <FavouriteButton
                variant="full"
                product={{ id: product.id, slug: product.slug, name: product.name, image: product.image, priceCents: product.priceCents }}
              />
            </div>
            <button
              type="button"
              onClick={() => add(true)}
              disabled={thisColorOut}
              className="btn-outline w-full disabled:cursor-not-allowed disabled:opacity-40"
            >
              Buy now · Cash on Delivery
            </button>
            <a
              href={`https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(waText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-[2px] py-2 text-xs font-medium uppercase tracking-wider text-[#128C7E] transition hover:bg-[#25D366]/10"
            >
              <svg viewBox="0 0 32 32" width="16" height="16" fill="currentColor" aria-hidden="true">
                <path d="M16 2.7C8.7 2.7 2.8 8.6 2.8 15.9c0 2.3.6 4.6 1.8 6.6L2.7 29.3l7-1.8c1.9 1 4.1 1.6 6.3 1.6 7.3 0 13.2-5.9 13.2-13.2S23.3 2.7 16 2.7zm0 24.1c-2 0-3.9-.5-5.6-1.5l-.4-.2-4.1 1.1 1.1-4-.3-.4c-1.1-1.8-1.7-3.8-1.7-5.9C5 9.8 9.9 4.9 16 4.9s11 4.9 11 11-4.9 10.9-11 10.9z" />
              </svg>
              Prefer WhatsApp? Order or ask about sizing
            </a>
          </div>
        )}

        {/* Reassurance */}
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-parchment pt-5 text-xs text-ink-soft">
          {[
            "Plain, unbranded packaging",
            "Cash on Delivery nationwide",
            `${site.exchangeDays}-day size exchange`,
            `Free delivery over ${formatPrice(site.freeShippingThresholdCents)}`,
          ].map((text) => (
            <li key={text} className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-champagne" aria-hidden="true" />
              <span>{text}</span>
            </li>
          ))}
        </ul>

        {children}
      </div>

      {/* Sticky mobile add-to-bag */}
      {!soldOut && (
        <div
          className={`fixed inset-x-0 bottom-0 z-40 border-t border-parchment bg-cream/95 px-4 py-3 backdrop-blur transition-transform duration-300 md:hidden ${
            showSticky ? "translate-y-0" : "translate-y-full"
          }`}
          aria-hidden={!showSticky}
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{product.name}</p>
              <p className="text-xs text-ink-soft">
                {formatPrice(product.priceCents)}
                {variant ? ` · ${variant}` : ""}
              </p>
            </div>
            <button
              type="button"
              tabIndex={showSticky ? 0 : -1}
              onClick={() => add()}
              disabled={thisColorOut}
              className="btn-primary shrink-0 !px-5 !py-3"
            >
              {thisColorOut ? "Sold out" : added ? "Added ✓" : sizeReady ? "Add to bag" : "Select size"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
