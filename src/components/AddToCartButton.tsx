"use client";

import { useState } from "react";
import { useCart } from "./CartProvider";
import { useToast } from "./ToastProvider";

type Props = {
  product: {
    id: string;
    slug: string;
    name: string;
    priceCents: number;
    image: string;
    sizeMl: number;
    stock: number;
  };
  showQuantity?: boolean;
};

export default function AddToCartButton({ product, showQuantity = false }: Props) {
  const { addItem } = useCart();
  const { toast } = useToast();
  // Never offer more than what's in stock (cart also caps at 10, so this is
  // the real ceiling). Avoids the "Added 10 to cart" lie when only 2 remain.
  const maxQty = Math.max(1, Math.min(product.stock, 10));
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const soldOut = product.stock <= 0;

  function handleAdd() {
    if (soldOut) return;
    // Clamp to actual stock so we never promise more than the system can fulfil.
    const finalQty = Math.min(quantity, product.stock);
    addItem(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        image: product.image,
        sizeMl: product.sizeMl,
      },
      finalQty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
    if (finalQty < quantity) {
      toast(
        "info",
        `Only ${product.stock} left — added ${finalQty} to cart`
      );
    } else {
      toast("success", `Added ${product.name} to cart`);
    }
  }

  return (
    <div className="flex items-stretch gap-3">
      {showQuantity && !soldOut && (
        <div className="flex items-center rounded-full border border-parchment bg-surface">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-4 py-2 text-lg leading-none transition hover:text-gold"
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-8 text-center text-sm" aria-live="polite">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
            className="px-4 py-2 text-lg leading-none transition hover:text-gold"
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={handleAdd}
        disabled={soldOut}
        className="btn-primary flex-1 !px-6 !py-3"
      >
        {soldOut ? "Sold out" : added ? "Added ✓" : "Add to cart"}
      </button>
    </div>
  );
}
