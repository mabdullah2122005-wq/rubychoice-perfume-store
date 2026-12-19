"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { site } from "@/lib/site";
import { PRICE_RANGES, SORTS } from "@/lib/product-query";
import { sizeLabel } from "@/lib/catalog";

/**
 * Filter bar for /shop and /shop/<collection>. Filters live in the URL
 * (shareable, back-button friendly). The page itself is pre-built, so a
 * change only rewrites the address (no page reload or server round trip);
 * ShopResults sees the new URL and loads the matching products.
 */
export default function ShopFilters({ sizes }: { sizes: string[] }) {
  const pathname = usePathname();
  const params = useSearchParams();

  function go(qs: string) {
    // Native history calls stay in sync with useSearchParams (Next.js).
    window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
  }

  function apply(updates: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page");
    go(next.toString());
  }

  return <FilterBar sizes={sizes} params={params} apply={apply} clear={() => go("")} />;
}

/**
 * Same bar, shown in the pre-built HTML until the page is interactive (the
 * URL can only be read in the browser), so nothing jumps when it swaps in.
 */
export function ShopFiltersPlaceholder({ sizes }: { sizes: string[] }) {
  return <FilterBar sizes={sizes} params={new URLSearchParams()} apply={() => {}} clear={() => {}} />;
}

function FilterBar({
  sizes,
  params,
  apply,
  clear,
}: {
  sizes: string[];
  params: Pick<URLSearchParams, "get" | "toString">;
  apply: (updates: Record<string, string>) => void;
  clear: () => void;
}) {
  // The box follows the address: a new search from the header shows here too.
  const urlQ = params.get("q") ?? "";
  const [q, setQ] = useState(urlQ);
  const [lastUrlQ, setLastUrlQ] = useState(urlQ);
  if (urlQ !== lastUrlQ) {
    setLastUrlQ(urlQ);
    setQ(urlQ);
  }
  const color = params.get("color") ?? "";
  const active = ["q", "size", "color", "sale", "price", "stock"].some((k) => params.get(k));
  const selectClass =
    "field !w-auto min-w-0 cursor-pointer !rounded-[2px] !py-2 !pl-3.5 !pr-8 text-sm";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            apply({ q: q.trim() });
          }}
          className="flex w-full overflow-hidden rounded-[2px] border border-parchment bg-surface transition focus-within:border-gold/60 sm:w-56"
          role="search"
        >
          <label htmlFor="shop-search" className="sr-only">Search products</label>
          <input
            id="shop-search"
            type="search"
            maxLength={80}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search in results…"
            className="w-full bg-transparent px-4 py-2 text-base outline-none placeholder:text-ink-soft/60 sm:text-sm"
          />
          <button type="submit" className="px-3 text-ink-soft hover:text-gold" aria-label="Search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.5-4.5" />
            </svg>
          </button>
        </form>

        <label className="sr-only" htmlFor="filter-size">Size</label>
        <select
          id="filter-size"
          className={selectClass}
          value={params.get("size") ?? ""}
          onChange={(e) => apply({ size: e.target.value })}
        >
          <option value="">All sizes</option>
          {sizes.map((s) => (
            <option key={s} value={s}>{sizeLabel(s)}</option>
          ))}
        </select>

        <label className="sr-only" htmlFor="filter-price">Price</label>
        <select
          id="filter-price"
          className={selectClass}
          value={params.get("price") ?? ""}
          onChange={(e) => apply({ price: e.target.value })}
        >
          <option value="">Any price</option>
          {PRICE_RANGES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>

        <label className="sr-only" htmlFor="filter-sort">Sort</label>
        <select
          id="filter-sort"
          className={selectClass}
          value={params.get("sort") ?? "popular"}
          onChange={(e) => apply({ sort: e.target.value === "popular" ? "" : e.target.value })}
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>

        <button
          type="button"
          aria-pressed={params.get("sale") === "1"}
          onClick={() => apply({ sale: params.get("sale") === "1" ? "" : "1" })}
          className={`rounded-[2px] border px-4 py-2 text-sm transition ${
            params.get("sale") === "1"
              ? "border-wine bg-wine text-white"
              : "border-parchment bg-surface hover:border-wine/50"
          }`}
        >
          On sale
        </button>

        <button
          type="button"
          aria-pressed={params.get("stock") === "in"}
          onClick={() => apply({ stock: params.get("stock") === "in" ? "" : "in" })}
          className={`rounded-[2px] border px-4 py-2 text-sm transition ${
            params.get("stock") === "in"
              ? "border-ink bg-ink text-cream"
              : "border-parchment bg-surface hover:border-ink/40"
          }`}
        >
          In stock
        </button>

        {active && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              clear();
            }}
            className="rounded-[2px] px-3 py-2 text-xs font-medium uppercase tracking-wider text-wine hover:bg-wine/10"
          >
            Clear filters ×
          </button>
        )}
      </div>

      {/* Colour swatches */}
      <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by colour">
        <span className="shrink-0 text-xs text-ink-soft">Colour:</span>
        {site.colorFamilies.map((c) => (
          <button
            key={c.name}
            type="button"
            title={c.name}
            aria-label={`${c.name}${color === c.name ? " (selected)" : ""}`}
            aria-pressed={color === c.name}
            onClick={() => apply({ color: color === c.name ? "" : c.name })}
            className={`h-7 w-7 shrink-0 rounded-full border transition ${
              color === c.name ? "ring-2 ring-gold ring-offset-2 ring-offset-cream" : "border-ink/15 hover:scale-110"
            }`}
            style={{ backgroundColor: c.hex }}
          />
        ))}
      </div>
    </div>
  );
}
