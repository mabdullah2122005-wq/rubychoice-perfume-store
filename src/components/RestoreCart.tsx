"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useCart, type CartItem } from "./CartProvider";

/** Puts a saved cart back and continues to checkout (same draft, so the order closes it). */
export default function RestoreCart({ token, items }: { token: string; items: CartItem[] }) {
  const { replaceItems } = useCart();
  const router = useRouter();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    replaceItems(items);
    try {
      localStorage.setItem("rc-checkout-draft", token);
    } catch {}
    router.replace("/checkout");
  }, [items, token, replaceItems, router]);

  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center" role="status">
      <h1 className="font-serif text-3xl">Restoring your cart…</h1>
      <p className="mt-3 text-sm text-ink-soft">Taking you to checkout.</p>
    </div>
  );
}
