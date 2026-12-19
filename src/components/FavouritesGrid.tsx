"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useFavourites } from "./FavouritesProvider";
import ProductCard, { type ProductCardData } from "./ProductCard";

export default function FavouritesGrid() {
  const { favourites, count, clear, remove } = useFavourites();
  const [products, setProducts] = useState<ProductCardData[] | null>(null);
  const [failed, setFailed] = useState(false);
  /** Ids already looked up: taking a heart off needs no new request. */
  const loaded = useRef(new Set<string>());

  const ids = favourites.map((f) => f.id).join(",");

  useEffect(() => {
    if (!ids) {
      setProducts([]);
      return;
    }
    const wanted = ids.split(",");
    if (wanted.every((id) => loaded.current.has(id))) return;
    let cancelled = false;
    setProducts(null);
    setFailed(false);
    fetch(`/api/products/by-ids?ids=${encodeURIComponent(ids)}`)
      .then((r) => {
        if (!r.ok) throw new Error("load failed");
        return r.json();
      })
      .then((data: { products?: ProductCardData[] }) => {
        if (cancelled) return;
        const found = data.products ?? [];
        loaded.current = new Set(wanted);
        setProducts(found);
        // Pieces no longer sold leave the list, so the count matches the page.
        for (const id of wanted) if (!found.some((p) => p.id === id)) remove(id);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [ids, remove]);

  if (count === 0) {
    return (
      <div className="py-20 text-center">
        <p className="font-serif text-2xl">No favourites yet</p>
        <p className="mt-2 text-sm text-ink-soft">
          Tap the heart on anything you like to save it here. No account needed.
        </p>
        <Link href="/shop" className="btn-primary mt-6">
          Browse the collection
        </Link>
      </div>
    );
  }

  if (failed) {
    return (
      <div className="py-20 text-center">
        <p className="font-serif text-2xl">Couldn&apos;t load your favourites.</p>
        <button type="button" onClick={() => window.location.reload()} className="btn-outline mt-6">
          Try again
        </button>
      </div>
    );
  }

  if (products === null) {
    return (
      <div className="flex justify-center py-20">
        <span
          role="status"
          aria-label="Loading your favourites"
          className="h-8 w-8 animate-spin rounded-full border-2 border-parchment border-t-ink"
        />
      </div>
    );
  }

  return (
    <div>
      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-ink-soft">
          {count} saved {count === 1 ? "item" : "items"}
        </p>
        <button
          type="button"
          onClick={clear}
          className="text-xs uppercase tracking-widest text-ink-soft transition hover:text-wine"
        >
          Clear all
        </button>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {products
          .filter((p) => favourites.some((f) => f.id === p.id))
          .map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
      </div>
    </div>
  );
}
