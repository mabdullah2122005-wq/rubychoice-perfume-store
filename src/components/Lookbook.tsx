"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/format";

export type Look = {
  title: string;
  image: string;
  alt: string;
  /** Hotspot position on the photo, in % from the left / top. */
  x: number;
  y: number;
  product: {
    slug: string;
    name: string;
    priceCents: number;
    compareAtCents: number | null;
    /** Colour shown in the photo; preselected on the product page. */
    color?: string;
  };
};

const numerals = ["I", "II", "III", "IV", "V", "VI"];

/**
 * "Shop the look": editorial photos with a pulsing "+" on the piece. Tapping
 * it opens a small card with the product, its price and a link that opens
 * the product page in the colour shown. One card is open at a time; tapping
 * elsewhere or pressing Escape closes it.
 */
export default function Lookbook({ looks }: { looks: Look[] }) {
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (!t.closest("[data-look-card],[data-look-spot]")) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-0"
    >
      {looks.map((look, i) => {
        const isOpen = open === i;
        const p = look.product;
        const href = `/product/${p.slug}${p.color ? `?color=${encodeURIComponent(p.color)}` : ""}`;
        const onSale = p.compareAtCents !== null && p.compareAtCents > p.priceCents;
        return (
          <figure key={look.image} className="w-[76vw] shrink-0 snap-start min-[480px]:w-[58vw] sm:w-[42vw] lg:w-auto">
            <div className="group relative aspect-[4/5] overflow-hidden bg-ink-soft/20">
              <Image
                src={look.image}
                alt={look.alt}
                fill
                sizes="(max-width: 640px) 76vw, (max-width: 1024px) 42vw, 300px"
                className={`object-cover transition duration-[1.2s] ease-out ${isOpen ? "scale-[1.04]" : "group-hover:scale-[1.03]"}`}
              />
              <span
                className={`pointer-events-none absolute inset-0 bg-ink/25 transition-opacity duration-500 ${isOpen ? "opacity-100" : "opacity-0"}`}
              />

              {/* Hotspot */}
              <button
                type="button"
                data-look-spot
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                aria-controls={`look-card-${i}`}
                aria-label={`${isOpen ? "Close" : "Shop"} ${p.name}`}
                style={{ left: `${look.x}%`, top: `${look.y}%` }}
                className="absolute z-10 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center"
              >
                {!isOpen && <span className="animate-hotspot absolute inset-1.5 rounded-full bg-cream" aria-hidden="true" />}
                <span className="relative grid h-8 w-8 place-items-center rounded-full bg-cream text-ink shadow-[0_6px_20px_rgba(28,21,23,0.35)] transition duration-300 hover:scale-110">
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                    className={`transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}
                  >
                    <path d="M12 4v16M4 12h16" />
                  </svg>
                </span>
              </button>

              {/* Product card */}
              <div
                id={`look-card-${i}`}
                data-look-card
                hidden={!isOpen}
                className="absolute inset-x-3 bottom-3 z-20 animate-fade-up bg-cream/95 p-4 text-ink shadow-[0_18px_40px_-12px_rgba(28,21,23,0.45)] backdrop-blur-md"
              >
                <p className="text-[9.5px] font-medium uppercase tracking-[0.28em] text-gold">In this look</p>
                <p className="mt-1.5 font-serif text-[1.15rem] leading-snug">{p.name}</p>
                <p className="mt-1 text-sm">
                  <span className={onSale ? "text-wine" : ""}>{formatPrice(p.priceCents)}</span>
                  {onSale && (
                    <span className="ml-2 text-xs text-ink-soft line-through">{formatPrice(p.compareAtCents!)}</span>
                  )}
                  {p.color && <span className="ml-2 text-xs text-ink-soft">· {p.color}</span>}
                </p>
                <Link href={href} className="btn-dark mt-3 w-full !px-4 !py-2.5">
                  Shop this piece
                </Link>
              </div>
            </div>

            <figcaption className="mt-4 flex items-baseline gap-3">
              <span className="font-serif text-sm italic text-champagne" aria-hidden="true">
                {numerals[i]}
              </span>
              <span className="min-w-0">
                <span className="block font-serif text-[1.3rem] italic leading-tight text-cream">{look.title}</span>
                <Link href={href} className="mt-1 block truncate text-xs text-cream/60 transition hover:text-cream">
                  {p.name} · {formatPrice(p.priceCents)}
                </Link>
              </span>
            </figcaption>
          </figure>
        );
      })}
    </div>
  );
}
