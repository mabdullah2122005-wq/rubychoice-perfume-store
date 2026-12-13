"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { site } from "@/lib/site";
import type { CollectionFilter } from "@/lib/collections";
import { parseShopQuery, toApiParams } from "@/lib/product-query";
import InfiniteProductGrid from "./InfiniteProductGrid";
import type { ProductCardData } from "./ProductCard";
import { ProductGridSkeleton } from "./Skeleton";

const PAGE_SIZE = 12;

type Results = { query: string; products: ProductCardData[]; total: number; totalPages: number };

/**
 * Product grid of a shop / collection page.
 *
 * The page is pre-built with the first page of products in their default
 * order (`initial`), so they show the moment the page opens. Filters, sort
 * and search live in the URL; when they differ from the default, the
 * matching products are loaded from /api/products (cached at the CDN), with
 * no page reload.
 */
export default function ShopResults({
  initial,
  total,
  preset,
  path,
}: {
  initial: ProductCardData[];
  total: number;
  preset?: CollectionFilter;
  path: string;
}) {
  const base = toApiParams(parseShopQuery({}, preset)).toString();
  // null until the URL has been read in the browser.
  const [urlQuery, setUrlQuery] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const query = urlQuery ?? base;
  const filtered = query !== base;

  const [results, setResults] = useState<Results | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!filtered) return;
    const ctrl = new AbortController();
    setFailed(false);
    fetch(`/api/products?${query}`, { signal: ctrl.signal })
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((data) => setResults({ query, products: data.products ?? [], total: data.total ?? 0, totalPages: data.totalPages ?? 1 }))
      .catch((err) => {
        if (err?.name !== "AbortError") setFailed(true);
      });
    return () => ctrl.abort();
  }, [query, filtered]);

  const shown: Results | null = !filtered
    ? { query: base, products: initial, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) }
    : results?.query === query
      ? results
      : null;

  return (
    <>
      <Suspense fallback={null}>
        <UrlQuery
          preset={preset}
          onChange={(apiQuery, search) => {
            setUrlQuery(apiQuery);
            setQ(search);
          }}
        />
      </Suspense>

      <p className="mb-4 text-sm text-ink-soft" aria-live="polite">
        {q && <span className="text-ink">Results for &ldquo;{q}&rdquo; · </span>}
        {shown ? `${shown.total} product${shown.total === 1 ? "" : "s"}` : failed ? "" : "Loading…"}
      </p>

      {failed && !shown ? (
        <div className="py-16 text-center">
          <p className="font-serif text-2xl">Couldn&apos;t load products.</p>
          <button type="button" onClick={() => window.location.reload()} className="btn-outline mt-6">
            Try again
          </button>
        </div>
      ) : !shown ? (
        <ProductGridSkeleton />
      ) : shown.products.length === 0 ? (
        <div className="py-20 text-center">
          {filtered ? (
            <>
              <p className="font-serif text-2xl">Nothing matches those filters.</p>
              <p className="mt-2 text-sm text-ink-soft">
                Try another size or colour, or{" "}
                <a href={path} className="text-gold-dark underline">
                  clear the filters
                </a>
                .
              </p>
            </>
          ) : (
            <>
              <p className="font-serif text-2xl">New pieces are on the way.</p>
              <p className="mt-2 text-sm text-ink-soft">
                Tell us what you&rsquo;re looking for and we&rsquo;ll help you find it.
              </p>
            </>
          )}
          <a
            href={`https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent("Assalam o Alaikum! I'm looking for something specific. Can you help?")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline mt-6"
          >
            Ask us on WhatsApp
          </a>
        </div>
      ) : (
        <InfiniteProductGrid
          // Remount (and reset paging) whenever the filters change.
          key={shown.query}
          initial={shown.products}
          total={shown.total}
          totalPages={shown.totalPages}
          apiQuery={shown.query}
        />
      )}
    </>
  );
}

/** Reads the filters from the address bar (browser only) and reports them. */
function UrlQuery({
  preset,
  onChange,
}: {
  preset?: CollectionFilter;
  onChange: (apiQuery: string, search: string) => void;
}) {
  const params = useSearchParams();
  const key = params.toString();
  useEffect(() => {
    const parsed = parseShopQuery(new URLSearchParams(key), preset);
    onChange(toApiParams(parsed).toString(), parsed.q);
    // onChange is a fresh closure each render; the URL is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, preset]);
  return null;
}
