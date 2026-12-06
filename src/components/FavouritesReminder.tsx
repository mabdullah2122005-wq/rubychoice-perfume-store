"use client";

import Link from "next/link";
import Image from "next/image";
import { useFavourites } from "./FavouritesProvider";
import { formatPrice } from "@/lib/format";

/**
 * Homepage reminder strip of the shopper's saved items. Renders nothing
 * for visitors with no favourites, so first-time visitors never see it.
 */
export default function FavouritesReminder() {
  const { favourites, count } = useFavourites();

  if (count === 0) return null;

  return (
    <section className="border-y border-parchment bg-cream-dark">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Don&apos;t forget</p>
            <h2 className="mt-3 font-serif text-[1.9rem] leading-[1.05] tracking-[-0.01em] sm:text-[2.6rem]">
              Your <em className="font-normal text-gold">favourites</em>
            </h2>
          </div>
          <Link href="/favourites" className="nav-link text-sm text-gold">
            View all →
          </Link>
        </div>

        <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto scroll-px-4 px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0">
          {favourites.slice(0, 12).map((item) => (
            <div
              key={item.id}
              className="w-40 shrink-0 snap-start sm:w-48"
            >
              <Link
                href={`/product/${item.slug}`}
                className="group block"
              >
                <span className="relative block aspect-[4/5] overflow-hidden bg-cream-dark">
                  <Image
                    src={item.image}
                    alt=""
                    fill
                    sizes="192px"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                </span>
                <span className="block pt-2.5">
                  <span className="block truncate font-serif text-sm group-hover:text-gold">
                    {item.name}
                  </span>
                  <span className="block text-xs text-ink-soft">{formatPrice(item.priceCents)}</span>
                </span>
              </Link>
              <Link
                href={`/product/${item.slug}`}
                className="mt-2 block w-full rounded-[2px] border border-ink/30 py-2 text-center text-[10px] font-medium uppercase tracking-[0.2em] transition hover:border-ink hover:bg-ink hover:text-cream"
              >
                Choose size
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
