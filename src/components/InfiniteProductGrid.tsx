"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ProductCard, { type ProductCardData } from "./ProductCard";

/**
 * Product grid that loads the next page automatically when the shopper
 * nears the bottom (IntersectionObserver sentinel — no "page 2" buttons).
 * `apiQuery` is the /api/products query string for the same filters.
 */
export default function InfiniteProductGrid({
  initial,
  total,
  totalPages,
  apiQuery,
}: {
  initial: ProductCardData[];
  total: number;
  totalPages: number;
  apiQuery: string;
}) {
  const [items, setItems] = useState<ProductCardData[]>(initial);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const done = page >= totalPages;

  const loadMore = useCallback(async () => {
    if (loading || page >= totalPages) return;
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams(apiQuery);
      params.set("page", String(page + 1));
      const res = await fetch(`/api/products?${params}`);
      if (!res.ok) throw new Error("load failed");
      const data = await res.json();
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...(data.products ?? []).filter((p: ProductCardData) => !seen.has(p.id))];
      });
      setPage((p) => p + 1);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [loading, page, totalPages, apiQuery]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || done) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      // Start fetching well before the shopper actually hits the bottom.
      { rootMargin: "700px 0px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore, done]);

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {items.map((p, i) => (
          <ProductCard key={p.id} product={p} priority={i < 4} />
        ))}
      </div>

      {/* Auto-load sentinel + status */}
      <div ref={sentinelRef} aria-hidden className="h-px" />
      <div className="mt-8 flex justify-center">
        {loading ? (
          <span
            role="status"
            aria-label="Loading more products"
            className="h-8 w-8 animate-spin rounded-full border-2 border-parchment border-t-gold"
          />
        ) : error ? (
          <button type="button" onClick={loadMore} className="btn-outline">
            Couldn&apos;t load more. Try again
          </button>
        ) : done && items.length > 0 ? (
          <p className="text-xs uppercase tracking-wider text-ink-soft">
            You&apos;ve seen all {total} product{total === 1 ? "" : "s"}
          </p>
        ) : null}
      </div>
    </div>
  );
}
