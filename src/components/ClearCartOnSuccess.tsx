"use client";

import { useEffect } from "react";
import { useCart } from "./CartProvider";

const KEY = "rc-cleared-order";

/**
 * Empties the bag after a completed checkout, once per order: opening the
 * same thank-you page again later must not empty a new bag.
 */
export default function ClearCartOnSuccess({ orderId }: { orderId: string }) {
  const { clear, ready } = useCart();
  useEffect(() => {
    if (!ready) return;
    try {
      if (localStorage.getItem(KEY) === orderId) return;
      localStorage.setItem(KEY, orderId);
    } catch {}
    clear();
  }, [clear, ready, orderId]);
  return null;
}
