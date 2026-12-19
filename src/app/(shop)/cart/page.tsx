"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart, cartLineId } from "@/components/CartProvider";
import FreeShippingBar from "@/components/FreeShippingBar";
import { OfferHint, SavingsLine, useCartSavings } from "@/components/CartSavings";
import { CartUpsellGrid } from "@/components/CartUpsell";
import CartNotices from "@/components/CartNotices";
import { formatPrice } from "@/lib/format";
import { listWords, prepaidLabels, site } from "@/lib/site";
import { variantLabel } from "@/lib/catalog";

export default function CartPage() {
  const { items, ready, count, subtotalCents, setQuantity, removeItem, maxFor } = useCart();
  const { best, hint } = useCartSavings(subtotalCents, count);
  const savingCents = best?.cents ?? 0;

  const shippingCents =
    subtotalCents >= site.freeShippingThresholdCents || subtotalCents === 0
      ? 0
      : site.shippingFlatCents;

  // The bag is read in the browser: until then don't claim it's empty.
  if (!ready) {
    return (
      <div className="mx-auto max-w-4xl px-4 pb-28 pt-10 sm:px-6 md:pb-10">
        <h1 className="font-serif text-4xl">Your bag</h1>
        <div className="mt-8 space-y-5" aria-hidden="true">
          <div className="h-24 animate-pulse bg-cream-dark" />
          <div className="h-24 animate-pulse bg-cream-dark" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="mx-auto mb-8 max-w-md text-left empty:hidden">
          <CartNotices />
        </div>
        <h1 className="font-serif text-4xl">Your bag is empty</h1>
        <p className="mt-3 text-ink-soft">
          Find your fit in bras, panties, nightwear and shapewear.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/shop" className="btn-primary">
            Start shopping
          </Link>
          <Link href="/size-guide" className="btn-outline">
            Find my size
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pb-28 pt-10 sm:px-6 md:pb-10">
      <h1 className="font-serif text-4xl">Your bag</h1>
      <div className="mt-5 empty:hidden">
        <CartNotices />
      </div>

      <ul className="mt-8 divide-y divide-parchment border-y border-parchment">
        {items.map((item) => (
          <li key={cartLineId(item)} className="flex gap-4 py-5">
            <Link href={`/product/${item.slug}`} className="relative block h-24 w-20 shrink-0 overflow-hidden bg-cream-dark">
              <Image src={item.image} alt="" fill sizes="80px" className="object-cover" />
            </Link>
            <div className="flex flex-1 flex-col justify-between">
              <div className="flex justify-between gap-4">
                <div>
                  <Link href={`/product/${item.slug}`} className="font-serif text-lg hover:text-gold-dark">
                    {item.name}
                  </Link>
                  {variantLabel(item.color, item.size) && (
                    <p className="text-xs text-ink-soft">{variantLabel(item.color, item.size)}</p>
                  )}
                </div>
                <p className="text-sm font-medium">
                  {formatPrice(item.priceCents * item.quantity)}
                </p>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center rounded-[2px] border border-parchment bg-surface">
                  <button
                    type="button"
                    onClick={() => setQuantity(cartLineId(item), item.quantity - 1)}
                    className="px-3.5 py-1 transition hover:text-gold"
                    aria-label={`Decrease ${item.name} quantity`}
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(cartLineId(item), item.quantity + 1)}
                    disabled={item.quantity >= maxFor(cartLineId(item))}
                    className="px-3.5 py-1 transition enabled:hover:text-gold disabled:cursor-not-allowed disabled:opacity-30"
                    aria-label={`Increase ${item.name} quantity`}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(cartLineId(item))}
                  className="text-xs uppercase tracking-widest text-wine hover:underline"
                >
                  Remove
                </button>
              </div>
              {item.quantity >= maxFor(cartLineId(item)) && (
                <p className="mt-1.5 text-xs text-ink-soft">
                  {maxFor(cartLineId(item)) < 10 ? `Only ${maxFor(cartLineId(item))} left in stock` : "10 is the most per order"}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      {/* Colour-shifting free-delivery progress */}
      <div className="mt-6">
        <FreeShippingBar />
      </div>

      {/* Reassurance strip */}
      <ul className="mt-4 grid grid-cols-3 gap-3 text-center text-[11px] text-ink-soft">
        {[
          { t: "Cash on Delivery", s: "Pay when it arrives" },
          { t: "Nationwide delivery", s: "In 2–4 working days" },
          { t: `${site.exchangeDays}-day exchange`, s: "Unworn, tags on" },
        ].map((b) => (
          <li key={b.t} className="border border-parchment bg-surface px-2 py-3">
            <p className="font-medium text-ink">{b.t}</p>
            <p className="mt-0.5">{b.s}</p>
          </li>
        ))}
      </ul>

      <div className="card-panel mt-6 ml-auto max-w-sm space-y-2 p-5 text-sm">
        <div className="flex justify-between">
          <span className="text-ink-soft">Subtotal</span>
          <span>{formatPrice(subtotalCents)}</span>
        </div>
        <SavingsLine best={best} />
        <div className="flex justify-between">
          <span className="text-ink-soft">Delivery (Cash on Delivery)</span>
          <span>{shippingCents === 0 ? "Free" : formatPrice(shippingCents)}</span>
        </div>
        {shippingCents > 0 && prepaidLabels().length > 0 && (
          <p className="text-xs text-ink-soft">
            Pay in advance ({listWords(prepaidLabels())}) and shipping is{" "}
            <span className="font-medium text-ink">free</span> — pick your
            method at checkout.
          </p>
        )}
        <div className="flex justify-between border-t border-parchment pt-2 text-base font-medium">
          <span>Total</span>
          <span>{formatPrice(subtotalCents - savingCents + shippingCents)}</span>
        </div>
        <OfferHint hint={hint} />
        <p className="text-xs text-ink-soft">
          Prices are confirmed against the catalog at checkout — discount codes
          are applied there too.
        </p>
        <Link href="/checkout" className="btn-primary mt-4 w-full">
          Proceed to checkout
        </Link>
      </div>

      <CartUpsellGrid />

      {/* Sticky checkout bar on phones */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-parchment bg-cream/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-3">
          <div className="shrink-0">
            <p className="text-[11px] text-ink-soft">Total</p>
            <p className="font-serif text-lg leading-none">{formatPrice(subtotalCents - savingCents + shippingCents)}</p>
          </div>
          <Link href="/checkout" className="btn-primary flex-1 text-center">
            Checkout
          </Link>
        </div>
      </div>
    </div>
  );
}
