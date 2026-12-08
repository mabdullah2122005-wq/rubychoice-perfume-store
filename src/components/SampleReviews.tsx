import Link from "next/link";
import Carousel from "./Carousel";
import StarRating from "./StarRating";
import { sampleReviews } from "@/lib/sample-reviews";

/**
 * Homepage review row filled with PREVIEW-ONLY sample reviews.
 * The homepage renders this only for signed-in owner/staff while the store
 * is closed (see `src/lib/sample-reviews.ts`), so customers never see it.
 */
export default function SampleReviews() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16" aria-labelledby="sample-reviews-title">
      <div className="mb-6 sm:mb-8">
        <p className="eyebrow">Customer love</p>
        <h2
          id="sample-reviews-title"
          className="mt-3 font-serif text-[1.75rem] leading-[1.1] tracking-[-0.01em] sm:text-[2.3rem]"
        >
          Loved across <em className="font-normal text-gold">Pakistan</em>
        </h2>
        <p className="mt-3 inline-flex items-center gap-2 border border-dashed border-champagne px-3 py-1.5 text-[11px] text-ink-soft">
          Sample reviews, shown only to you and your staff. They disappear when the store goes live.
        </p>
      </div>

      <Carousel
        label="Customer reviews"
        itemClassName="w-[80vw] min-[420px]:w-[68vw] sm:w-[46vw] md:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]"
      >
        {sampleReviews.map((r) => (
          <figure key={r.name + r.product.slug} className="flex h-full flex-col border border-parchment bg-surface p-6 sm:p-7">
            <StarRating value={r.rating} size={13} />
            <blockquote className="mt-4 flex-1">
              <p className="text-lg leading-snug">“{r.title}”</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{r.body}</p>
            </blockquote>
            <figcaption className="mt-5 flex items-center gap-3 border-t border-parchment pt-4">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blush text-sm font-medium text-gold"
                aria-hidden="true"
              >
                {r.name.charAt(0)}
              </span>
              <span className="min-w-0">
                <span className="block text-sm">
                  {r.name} <span className="text-ink-soft">· {r.city}</span>
                </span>
                <Link
                  href={`/product/${r.product.slug}`}
                  className="block truncate text-[10.5px] uppercase tracking-[0.18em] text-gold hover:underline"
                >
                  {r.product.name}
                </Link>
              </span>
            </figcaption>
          </figure>
        ))}
      </Carousel>
    </section>
  );
}
