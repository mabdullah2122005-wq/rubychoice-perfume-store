"use client";

import Image from "next/image";
import { useState } from "react";
import { colorPhotos, type ColorOption } from "@/lib/catalog";

/**
 * Big photo + a row of small ones: every colour's photos (main photo plus any
 * extra photos), in colour order. Tapping a small photo of another colour
 * also picks that colour. Used by the product page and the quick view.
 */
export default function ProductGallery({
  name,
  image,
  images = [],
  colors,
  colorIdx,
  onPickColor,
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
  onPickColor: (i: number) => void;
  /** Overlay on the big photo (e.g. "20% off"). */
  badge?: React.ReactNode;
  /** Shorter big photo on phones (quick view). */
  compact?: boolean;
  preload?: boolean;
}) {
  const slides = colors.length
    ? colors.flatMap((c, i) => colorPhotos(c, image).map((src) => ({ src, colorIdx: i, color: c.name })))
    : [...new Set([image, ...images])].map((src) => ({ src, colorIdx: 0, color: "" }));
  const [picked, setPicked] = useState(0);
  // Show the picked photo while it belongs to the chosen colour; after a
  // colour change elsewhere (swatch), jump to that colour's first photo.
  const active =
    slides[picked]?.colorIdx === colorIdx ? picked : Math.max(0, slides.findIndex((s) => s.colorIdx === colorIdx));
  const slide = slides[active];

  return (
    <div>
      <div
        className={`relative overflow-hidden bg-cream-dark ${
          compact ? "h-[32vh] min-h-52 md:h-auto md:aspect-[4/5]" : "aspect-[4/5]"
        }`}
      >
        <Image
          key={slide.src}
          src={slide.src}
          alt={`${name}${slide.color ? ` in ${slide.color}` : ""}`}
          fill
          preload={preload}
          sizes={compact ? "(max-width: 768px) 94vw, 460px" : "(max-width: 768px) 92vw, 560px"}
          className="animate-fade-in object-cover"
        />
        {badge}
      </div>
      {slides.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto" role="group" aria-label="Photos">
          {slides.map((s, i) => (
            <button
              key={`${s.src}-${i}`}
              type="button"
              onClick={() => {
                setPicked(i);
                if (s.colorIdx !== colorIdx) onPickColor(s.colorIdx);
              }}
              aria-label={s.color ? `Show ${s.color}` : `Show photo ${i + 1}`}
              aria-pressed={i === active}
              className={`relative aspect-[4/5] shrink-0 overflow-hidden border transition ${compact ? "w-14" : "w-16 sm:w-20"} ${
                i === active ? "border-ink" : "border-transparent opacity-80 hover:opacity-100"
              }`}
            >
              <Image src={s.src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
