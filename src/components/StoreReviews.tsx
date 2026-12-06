import Link from "next/link";
import Image from "next/image";
import StarRating from "./StarRating";
import VerifiedBadge from "./VerifiedBadge";
import { showStoreScore } from "@/lib/reviews";

export type StoreReview = {
  id: string;
  rating: number;
  title: string;
  body: string;
  authorName: string;
  verified: boolean;
  product: { slug: string; name: string; image: string };
};

/**
 * "Loved by our customers" — recent 4★+ reviews from across the store, as a
 * swipeable row, with the store-wide average. Shown on product pages so a
 * product with few reviews of its own still carries social proof.
 */
export default function StoreReviews({
  reviews,
  average,
  count,
}: {
  reviews: StoreReview[];
  average: number;
  count: number;
}) {
  if (reviews.length < 2) return null;
  return (
    <section className="mt-16 border-t border-parchment pt-10" aria-labelledby="store-reviews-title">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <p className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.28em] text-gold">
            <span className="h-px w-8 bg-gold/60" aria-hidden="true" />
            Customer voice
          </p>
          <h2 id="store-reviews-title" className="mt-3 font-serif text-3xl sm:text-4xl">
            Loved by our <span className="italic text-gold">customers</span>
          </h2>
        </div>
        {showStoreScore({ average, count }) && (
          <div className="flex items-center gap-3">
            <span className="font-serif text-4xl leading-none text-ink">{average.toFixed(1)}</span>
            <div className="text-xs leading-snug text-ink-soft">
              <StarRating value={average} size={13} />
              <p className="mt-1">
                from {count.toLocaleString("en-PK")} review{count === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="no-scrollbar -mx-4 mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {reviews.map((r) => (
          <figure
            key={r.id}
            className="flex w-[78%] max-w-[300px] shrink-0 snap-start flex-col border border-parchment bg-surface sm:w-[280px]"
          >
            <Link
              href={`/product/${r.product.slug}`}
              className="relative block aspect-[4/3] overflow-hidden bg-cream-dark"
              tabIndex={-1}
              aria-hidden="true"
            >
              <Image
                src={r.product.image}
                alt=""
                fill
                sizes="300px"
                className="object-cover transition duration-700 hover:scale-[1.04]"
              />
            </Link>
            <div className="flex flex-1 flex-col p-5">
              <StarRating value={r.rating} size={13} />
              <blockquote className="mt-3 flex-1">
                <p className="font-serif text-lg leading-snug">&ldquo;{r.title}&rdquo;</p>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">{r.body}</p>
              </blockquote>
              <figcaption className="mt-4 border-t border-parchment pt-3">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[10.5px] uppercase tracking-[0.2em] text-ink">{r.authorName}</span>
                  {r.verified && <VerifiedBadge />}
                </span>
                <Link
                  href={`/product/${r.product.slug}`}
                  className="mt-1 block truncate text-xs text-ink-soft hover:text-gold"
                >
                  {r.product.name}
                </Link>
              </figcaption>
            </div>
          </figure>
        ))}
      </div>
    </section>
  );
}
