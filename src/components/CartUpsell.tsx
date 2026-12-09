"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useCart } from "./CartProvider";
import ProductCard, { type ProductCardData } from "./ProductCard";
import { formatPrice } from "@/lib/format";
import { colorsFor, discountPercent, firstAvailableColor, sizeLabel, sizesFor, soldOutSet, variantKey, ONE_SIZE } from "@/lib/catalog";

// "Complete your order" suggestions (api/recommendations): pieces that go
// with what's already in the bag. Compact rows in the cart drawer, a card
// grid on the cart page. One request per distinct bag, cached for the visit.

const cache = new Map<string, Promise<ProductCardData[]>>();

function load(key: string): Promise<ProductCardData[]> {
  let hit = cache.get(key);
  if (!hit) {
    hit = fetch(`/api/recommendations?ids=${encodeURIComponent(key)}`)
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((d: { products?: ProductCardData[] }) => d.products ?? [])
      .catch(() => {
        cache.delete(key);
        return [];
      });
    cache.set(key, hit);
  }
  return hit;
}

function useSuggestions(active: boolean): ProductCardData[] {
  const { items } = useCart();
  const ids = [...new Set(items.map((i) => i.id))].sort();
  const key = ids.join(",");
  const [products, setProducts] = useState<ProductCardData[]>([]);

  useEffect(() => {
    if (!active || !key) return;
    let live = true;
    load(key).then((list) => {
      if (live) setProducts(list);
    });
    return () => {
      live = false;
    };
  }, [active, key]);

  // Never suggest something that's already in the bag (covers the moment
  // between adding a suggestion and the refreshed list arriving).
  return products.filter((p) => !ids.includes(p.id));
}

/** Cart drawer version: up to 3 compact rows with size + add. */
export function CartUpsellRows({ active }: { active: boolean }) {
  const products = useSuggestions(active).slice(0, 3);
  if (products.length === 0) return null;
  return (
    <section className="border-t border-parchment py-4" aria-labelledby="upsell-drawer-title">
      <h3 id="upsell-drawer-title" className="text-[10px] font-medium uppercase tracking-[0.22em] text-ink-soft">
        Complete your order
      </h3>
      <ul className="mt-3 space-y-3">
        {products.map((p) => (
          <UpsellRow key={p.id} product={p} />
        ))}
      </ul>
    </section>
  );
}

function UpsellRow({ product }: { product: ProductCardData }) {
  const { addItem, closeCart } = useCart();
  const sizes = sizesFor(product);
  const needsSize = !(sizes.length === 1 && sizes[0] === ONE_SIZE);
  const outSet = soldOutSet(product.soldOut);
  const colors = colorsFor(product);
  const color = colors[firstAvailableColor(colors, sizes, outSet)];
  const isOut = (s: string) => outSet.has(variantKey(s, color?.name ?? ""));
  const [size, setSize] = useState("");
  const [missing, setMissing] = useState(false);
  const discount = discountPercent(product.priceCents, product.compareAtCents);
  const href = `/product/${product.slug}`;
  const selectId = `upsell-size-${product.id}`;

  function add() {
    if (needsSize && !size) {
      setMissing(true);
      document.getElementById(selectId)?.focus();
      return;
    }
    addItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      priceCents: product.priceCents,
      image: color?.image || product.image,
      size: needsSize ? size : ONE_SIZE,
      color: color?.name ?? "",
    });
  }

  return (
    <li className="flex gap-3">
      <Link
        href={href}
        onClick={closeCart}
        className="relative block h-[70px] w-14 shrink-0 overflow-hidden border border-parchment bg-cream-dark"
      >
        <Image src={color?.image || product.image} alt="" fill sizes="56px" className="object-cover" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={href} onClick={closeCart} className="line-clamp-1 font-serif text-[13px] leading-snug hover:text-gold-dark">
          {product.name}
        </Link>
        <p className="mt-0.5 flex items-baseline gap-1.5 text-xs">
          <span>{formatPrice(product.priceCents)}</span>
          {discount > 0 && (
            <span className="text-[10px] text-ink-soft line-through">{formatPrice(product.compareAtCents!)}</span>
          )}
        </p>
        <div className="mt-1.5 flex gap-1.5">
          {needsSize && (
            <>
              <label htmlFor={selectId} className="sr-only">
                Size for {product.name}
              </label>
              <select
                id={selectId}
                value={size}
                onChange={(e) => {
                  setSize(e.target.value);
                  setMissing(false);
                }}
                aria-invalid={missing}
                className={`h-8 min-w-0 flex-1 cursor-pointer rounded-[2px] border bg-surface px-2 text-[12px] outline-none ${
                  missing ? "border-wine" : "border-parchment hover:border-ink/40"
                }`}
              >
                <option value="">{missing ? "Choose size" : "Size"}</option>
                {sizes.map((s) => (
                  <option key={s} value={s} disabled={isOut(s)}>
                    {isOut(s) ? `${sizeLabel(s)} · sold out` : sizeLabel(s)}
                  </option>
                ))}
              </select>
            </>
          )}
          <button
            type="button"
            onClick={add}
            className={`h-8 shrink-0 rounded-[2px] border border-ink px-3 text-[10px] font-medium uppercase tracking-[0.18em] transition hover:bg-ink hover:text-cream ${
              needsSize ? "" : "ml-auto"
            }`}
          >
            + Add
          </button>
        </div>
      </div>
    </li>
  );
}

/** Cart page version: a row of full product cards. */
export function CartUpsellGrid() {
  const products = useSuggestions(true).slice(0, 4);
  if (products.length === 0) return null;
  return (
    <section className="mt-14 border-t border-parchment pt-10" aria-labelledby="upsell-page-title">
      <h2 id="upsell-page-title" className="font-serif text-3xl">
        Complete your <span className="text-gold">order</span>
      </h2>
      <p className="mt-1 text-sm text-ink-soft">Pieces that go with what&rsquo;s in your bag.</p>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
