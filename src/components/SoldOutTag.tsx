const Diamond = () => <span className="h-[5px] w-[5px] shrink-0 rotate-45 bg-champagne" aria-hidden="true" />;

/**
 * "Sold out" on a product photo, in the store's ivory + champagne style.
 * `ribbon`: a slim see-through band along the bottom edge of a product card,
 * so the model and the piece stay uncovered. `label`: a small tag in the top
 * left of the big gallery photo, whose bottom corners hold the zoom button
 * and the photo counter.
 */
export default function SoldOutTag({ variant = "ribbon" }: { variant?: "ribbon" | "label" }) {
  if (variant === "label") {
    return (
      <span className="pointer-events-none absolute left-3 top-3 z-[6] inline-flex items-center gap-2.5 rounded-[2px] border border-champagne/50 bg-cream/95 px-3 py-2 text-[10px] font-medium uppercase leading-none tracking-[0.24em] text-ink shadow-[0_2px_10px_rgb(28_21_23/0.08)] sm:left-4 sm:top-4 sm:text-[11px]">
        <Diamond />
        Sold out
        <Diamond />
      </span>
    );
  }
  return (
    <span className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] flex h-7 items-center justify-center gap-2.5 border-t border-champagne/40 bg-cream/85 text-[9.5px] font-medium uppercase leading-none tracking-[0.28em] text-ink backdrop-blur-[3px] sm:h-8 sm:text-[10px]">
      <Diamond />
      Sold out
      <Diamond />
    </span>
  );
}
