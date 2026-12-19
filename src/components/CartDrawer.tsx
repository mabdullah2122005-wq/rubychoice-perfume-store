"use client";

import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCart, cartLineId } from "./CartProvider";
import FreeShippingBar from "./FreeShippingBar";
import { OfferHint, SavingsLine, useCartSavings } from "./CartSavings";
import { CartUpsellRows } from "./CartUpsell";
import CartNotices from "./CartNotices";
import { formatPrice } from "@/lib/format";
import { variantLabel } from "@/lib/catalog";
import { site } from "@/lib/site";

/**
 * Slide-out mini cart. CartProvider opens it whenever an item is added;
 * the header cart icon opens it too. Escape / overlay click closes.
 */
export default function CartDrawer() {
  const { items, count, subtotalCents, isOpen, closeCart, setQuantity, removeItem, maxFor } = useCart();
  const { best, hint } = useCartSavings(subtotalCents, count);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", onKey);
    // Lock page scroll behind the drawer.
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [isOpen, closeCart]);

  return (
    <div
      className={`fixed inset-0 z-[60] ${isOpen ? "" : "pointer-events-none"}`}
      aria-hidden={!isOpen}
    >
      {/* Overlay */}
      <div
        onClick={closeCart}
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute right-0 top-0 flex h-full w-full max-w-sm flex-col bg-cream transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0 shadow-2xl" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-parchment px-5 py-4">
          <h2 className="font-serif text-xl">
            Your cart{items.length > 0 ? ` (${items.reduce((s, i) => s + i.quantity, 0)})` : ""}
          </h2>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="p-1 text-ink-soft transition hover:text-ink"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="px-5 pt-3 empty:hidden">
          <CartNotices />
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="font-serif text-2xl">Your bag is empty</p>
            <p className="text-sm text-ink-soft">Find your fit in bras, panties, nightwear and more.</p>
            <Link href="/shop" onClick={closeCart} className="btn-primary mt-2">
              Start shopping
            </Link>
            <Link href="/size-guide" onClick={closeCart} className="text-xs text-gold-dark underline">
              Not sure of your size?
            </Link>
          </div>
        ) : (
          <>
            {/* Free-delivery nudge (colour-shifting) */}
            <div className="border-b border-parchment px-5 py-3">
              <FreeShippingBar compact />
            </div>

            <div className="flex-1 overflow-y-auto px-5">
              <ul className="divide-y divide-parchment">
                {items.map((item) => (
                  <li key={cartLineId(item)} className="flex gap-3 py-4">
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={closeCart}
                      className="relative block h-20 w-16 shrink-0 overflow-hidden border border-parchment bg-cream-dark"
                    >
                      <Image src={item.image} alt="" fill sizes="64px" className="object-cover" />
                    </Link>
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex justify-between gap-2">
                        <div>
                          <Link
                            href={`/product/${item.slug}`}
                            onClick={closeCart}
                            className="font-serif text-sm leading-snug hover:text-gold-dark"
                          >
                            {item.name}
                          </Link>
                          {variantLabel(item.color, item.size) && (
                            <p className="text-[11px] text-ink-soft">{variantLabel(item.color, item.size)}</p>
                          )}
                        </div>
                        <span className="text-sm font-medium">
                          {formatPrice(item.priceCents * item.quantity)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center rounded-[2px] border border-parchment bg-surface text-sm">
                          <button
                            type="button"
                            onClick={() => setQuantity(cartLineId(item), item.quantity - 1)}
                            className="px-2.5 py-0.5 transition hover:text-gold"
                            aria-label={`Decrease ${item.name} quantity`}
                          >
                            −
                          </button>
                          <span className="w-6 text-center text-xs">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity(cartLineId(item), item.quantity + 1)}
                            disabled={item.quantity >= maxFor(cartLineId(item))}
                            className="px-2.5 py-0.5 transition enabled:hover:text-gold disabled:cursor-not-allowed disabled:opacity-30"
                            aria-label={`Increase ${item.name} quantity`}
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(cartLineId(item))}
                          className="text-[10px] uppercase tracking-widest text-wine hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                      {item.quantity >= maxFor(cartLineId(item)) && (
                        <p className="mt-1 text-[11px] text-ink-soft">
                          {maxFor(cartLineId(item)) < 10 ? `Only ${maxFor(cartLineId(item))} left in stock` : "10 is the most per order"}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <CartUpsellRows active={isOpen} />
            </div>

            <div className="space-y-3 border-t border-parchment px-5 py-4">
              <div className="flex justify-between text-sm">
                <span className="text-ink-soft">Subtotal</span>
                <span className="font-medium">{formatPrice(subtotalCents)}</span>
              </div>
              <SavingsLine best={best} />
              <OfferHint hint={hint} />
              <p className="text-xs text-ink-soft">
                Shipping and discount codes are applied at checkout.
              </p>
              <Link href="/checkout" onClick={closeCart} className="btn-primary w-full">
                Checkout · Cash on Delivery
              </Link>
              <p className="text-center text-[11px] text-ink-soft">
                Wrong size? Exchange it within {site.exchangeDays} days
              </p>
              <Link
                href="/cart"
                onClick={closeCart}
                className="block text-center text-xs uppercase tracking-widest text-ink-soft hover:text-ink"
              >
                View full cart
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
