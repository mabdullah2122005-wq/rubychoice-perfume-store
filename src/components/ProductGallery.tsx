"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { colorPhotos, type ColorOption } from "@/lib/catalog";

/**
 * Product photos for the CHOSEN colour only: pick Black and only the black
 * photos show (main photo + its extra photos). The big photo slides: swipe
 * or scroll it, use the ‹ › buttons (they wrap round), the arrow keys, or
 * tap a small photo below. Choosing another colour starts again at that
 * colour's first photo. Used by the product page and the quick view.
 */
export default function ProductGallery({
  name,
  image,
  images = [],
  colors,
  colorIdx,
  badge,
  compact = false,
  preload = false,
}: {
  name: string;
  /** Product main image (fallback for colours without their own photo). */
  image: string;
  /** Extra photos of a product without colours. */
  images?: string[];
  colors: ColorOption[];
  colorIdx: number;
  /** Overlay on the big photo (e.g. "20% off"). */
  badge?: React.ReactNode;
  /** Shorter big photo on phones (quick view). */
  compact?: boolean;
  preload?: boolean;
}) {
  const color = colors.length ? (colors[colorIdx] ?? colors[0]) : undefined;
  const photos = color ? colorPhotos(color, image) : [...new Set([image, ...images])];
  // Keyed by colour: a new colour gets a fresh slider at its first photo.
  return (
    <ColourPhotos
      key={`${colorIdx}:${photos.join("|")}`}
      name={name}
      colorName={color?.name ?? ""}
      photos={photos}
      badge={badge}
      compact={compact}
      preload={preload}
    />
  );
}

function ColourPhotos({
  name,
  colorName,
  photos,
  badge,
  compact,
  preload,
}: {
  name: string;
  colorName: string;
  photos: string[];
  badge?: React.ReactNode;
  compact: boolean;
  preload: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const many = photos.length > 1;
  const label = `${name}${colorName ? ` in ${colorName}` : ""}`;

  function go(i: number) {
    const el = trackRef.current;
    if (!el) return;
    const n = (i + photos.length) % photos.length;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: n * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
    setActive(n);
  }

  // Swipes and trackpad scrolls move the track directly; follow along.
  function onScroll() {
    const el = trackRef.current;
    if (!el || !el.clientWidth) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active && i >= 0 && i < photos.length) setActive(i);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!many) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(active + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(active - 1);
    }
  }

  const arrow =
    "absolute top-1/2 z-10 flex -translate-y-1/2 items-center justify-center rounded-full bg-cream/90 text-ink shadow-md shadow-black/10 transition hover:bg-ink hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
  const arrowSize = compact ? "h-9 w-9" : "h-10 w-10 sm:h-11 sm:w-11";

  return (
    <div onKeyDown={onKeyDown}>
      <div
        className={`relative overflow-hidden bg-cream-dark ${
          compact ? "h-[32vh] min-h-52 md:h-auto md:aspect-[4/5]" : "aspect-[4/5]"
        }`}
      >
        <div
          ref={trackRef}
          onScroll={onScroll}
          role="region"
          aria-roledescription="carousel"
          aria-label={`${label}: photos`}
          tabIndex={many ? 0 : -1}
          className="no-scrollbar animate-fade-in absolute inset-0 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain outline-none"
        >
          {photos.map((src, i) => (
            <div
              key={src}
              className="relative h-full w-full shrink-0 snap-center snap-always"
              role="group"
              aria-roledescription="slide"
              aria-label={many ? `${i + 1} of ${photos.length}` : undefined}
            >
              <Image
                src={src}
                alt={`${label}${many ? `, photo ${i + 1} of ${photos.length}` : ""}`}
                fill
                {...(i === 0 && preload ? { preload: true } : { loading: i === 0 ? undefined : ("eager" as const) })}
                sizes={compact ? "(max-width: 768px) 94vw, 460px" : "(max-width: 768px) 92vw, 560px"}
                className="object-cover"
              />
            </div>
          ))}
        </div>
        {badge}
        {many && (
          <>
            <button type="button" onClick={() => go(active - 1)} aria-label="Previous photo" className={`${arrow} ${arrowSize} left-2.5 sm:left-3`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" />
              </svg>
            </button>
            <button type="button" onClick={() => go(active + 1)} aria-label="Next photo" className={`${arrow} ${arrowSize} right-2.5 sm:right-3`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
            <span
              className="pointer-events-none absolute bottom-3 right-3 z-10 rounded-full bg-cream/90 px-2.5 py-1 text-[11px] tabular-nums tracking-wide text-ink"
              aria-live="polite"
            >
              {active + 1} / {photos.length}
            </span>
          </>
        )}
      </div>
      {many && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto" role="group" aria-label={`${label}: choose a photo`}>
          {photos.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => go(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-pressed={i === active}
              className={`relative aspect-[4/5] shrink-0 overflow-hidden border transition ${compact ? "w-14" : "w-16 sm:w-20"} ${
                i === active ? "border-ink" : "border-transparent opacity-75 hover:opacity-100"
              }`}
            >
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
