"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { trackShopEvent } from "@/lib/track";
import { applyCartCheck, type CartCheckLine } from "@/lib/cart-check";

export type CartItem = {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  image: string;
  /** e.g. "34B", "M" or "One Size". */
  size: string;
  /** Colour name, "" when the product has no colour options. */
  color: string;
  quantity: number;
};

type CartContextValue = {
  items: CartItem[];
  /** False until the saved bag has been read: an empty `items` then means "not known yet". */
  ready: boolean;
  count: number;
  subtotalCents: number;
  /** True while the slide-out cart drawer is visible. */
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  /** `open: false` adds without sliding the bag open ("Buy now" goes straight to checkout). */
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number, options?: { open?: boolean }) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  removeItem: (lineId: string) => void;
  clear: () => void;
  /** Swap the whole cart (restoring a saved cart from a reminder link). */
  replaceItems: (items: CartItem[]) => void;
  /** The most this line can hold: pieces in stock, at most 10. */
  maxFor: (lineId: string) => number;
  /** What the last stock/price check changed ("… has sold out"), until dismissed. */
  notices: string[];
  dismissNotices: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
// v2: lingerie lines (size + colour). v1 carts held perfume sizes in ml and
// are simply ignored.
const STORAGE_KEY = "rubychoice-cart-v2";
const MAX_QTY = 10;
/** A bag checked longer ago than this is checked again when the shopper comes back to the tab. */
const RECHECK_MS = 60_000;

// A cart line is a product in one size and colour — so a 34B Black and a
// 36C Black of the same bra are two separate lines.
export function cartLineId(item: { id: string; size: string; color: string }): string {
  return `${item.id}:${item.size}:${item.color}`;
}

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (i) =>
          i &&
          typeof i.id === "string" &&
          typeof i.size === "string" &&
          typeof i.color === "string" &&
          Number.isFinite(i.priceCents) &&
          Number.isFinite(i.quantity) &&
          i.quantity >= 1
      )
      .map((i) => ({ ...i, quantity: Math.min(MAX_QTY, Math.floor(i.quantity)) }))
      .slice(0, 20);
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [notices, setNotices] = useState<string[]>([]);

  useEffect(() => {
    setItems(loadCart());
    setHydrated(true);
    // Another tab changed the bag: follow it, so the two never overwrite
    // each other (shoppers open several products in new tabs).
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setItems(loadCart());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // The bag against today's stock and prices: after it loads, when a line is
  // added, when it opens, and when the shopper comes back to the tab. If the
  // check fails nothing changes; checkout always checks everything again.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  const checkedAt = useRef(0);
  const onCheckout = usePathname().startsWith("/checkout");
  const lineKey = items.map(cartLineId).sort().join(",");
  useEffect(() => {
    if (!hydrated || !lineKey || onCheckout) return;
    let live = true;
    const check = async () => {
      const asked = itemsRef.current;
      if (asked.length === 0) return;
      checkedAt.current = Date.now();
      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: asked.map((i) => ({ id: i.id, size: i.size, color: i.color, quantity: i.quantity })) }),
        });
        if (!res.ok || !live) return;
        const data: { lines?: CartCheckLine[] } = await res.json();
        if (!live || !Array.isArray(data.lines)) return;
        const before = itemsRef.current;
        const result = applyCartCheck(before, data.lines);
        setLimits((prev) => ({ ...prev, ...result.limits }));
        if (JSON.stringify(result.items) !== JSON.stringify(before)) setItems(result.items);
        if (result.notices.length) setNotices((prev) => [...new Set([...prev, ...result.notices])].slice(-4));
      } catch {
        // offline: keep the bag as it is
      }
    };
    check();
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - checkedAt.current > RECHECK_MS) check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hydrated, lineKey, isOpen, onCheckout]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage full/unavailable — cart still works in memory
    }
  }, [items, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1, { open = true }: { open?: boolean } = {}) => {
      const most = limits[cartLineId(item)] ?? MAX_QTY;
      setItems((prev) => {
        const lineId = cartLineId(item);
        const existing = prev.find((i) => cartLineId(i) === lineId);
        if (existing) {
          return prev.map((i) =>
            cartLineId(i) === lineId
              ? { ...i, quantity: Math.min(MAX_QTY, most, i.quantity + quantity) }
              : i
          );
        }
        return [...prev, { ...item, quantity: Math.min(MAX_QTY, most, quantity) }];
      });
      // Adding to cart slides the drawer open so the shopper sees it landed.
      if (open) setIsOpen(true);
      trackShopEvent("AddToCart", {
        items: [{ id: item.id, name: item.name, priceCents: item.priceCents, quantity }],
        valueCents: item.priceCents * quantity,
      });
    },
    [limits]
  );

  const maxFor = useCallback((lineId: string) => Math.min(MAX_QTY, limits[lineId] ?? MAX_QTY), [limits]);
  const dismissNotices = useCallback(() => setNotices([]), []);

  const setQuantity = useCallback((lineId: string, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => cartLineId(i) !== lineId)
        : prev.map((i) =>
            cartLineId(i) === lineId ? { ...i, quantity: Math.min(maxFor(lineId), quantity) } : i
          )
    );
  }, [maxFor]);

  const removeItem = useCallback((lineId: string) => {
    setItems((prev) => prev.filter((i) => cartLineId(i) !== lineId));
  }, []);

  const clear = useCallback(() => {
    setItems([]);
    setNotices([]);
  }, []);

  const replaceItems = useCallback((next: CartItem[]) => {
    const clean = next.slice(0, 20).map((i) => ({ ...i, quantity: Math.max(1, Math.min(MAX_QTY, i.quantity)) }));
    // Written straight away too: on a fresh page load this can run before the
    // provider's own first load from storage, which would otherwise win.
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch {}
    setItems(clean);
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotalCents = items.reduce(
      (sum, i) => sum + i.priceCents * i.quantity,
      0
    );
    return {
      items,
      ready: hydrated,
      count,
      subtotalCents,
      isOpen,
      openCart,
      closeCart,
      addItem,
      setQuantity,
      removeItem,
      clear,
      replaceItems,
      maxFor,
      notices,
      dismissNotices,
    };
  }, [items, hydrated, isOpen, openCart, closeCart, addItem, setQuantity, removeItem, clear, replaceItems, maxFor, notices, dismissNotices]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
