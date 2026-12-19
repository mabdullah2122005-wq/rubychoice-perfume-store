// Compares the bag with today's stock and prices (api/cart). Pure, client-safe.
import type { CartItem } from "@/components/CartProvider";
import { formatPrice } from "./format";
import { variantLabel } from "./catalog";

export type CartCheckLine = {
  id: string;
  size: string;
  color: string;
  /** Pieces that can be ordered now; 0 = sold out or no longer sold. */
  available: number;
  slug?: string;
  name?: string;
  priceCents?: number;
  image?: string;
};

const keyOf = (i: { id: string; size: string; color: string }) => `${i.id}:${i.size}:${i.color}`;

/**
 * The corrected bag, what changed (in words for the shopper) and the most
 * each line can hold. Lines the answer doesn't mention are left alone.
 */
export function applyCartCheck(items: CartItem[], lines: CartCheckLine[]): { items: CartItem[]; notices: string[]; limits: Record<string, number> } {
  const byKey = new Map(lines.map((l) => [keyOf(l), l]));
  const notices: string[] = [];
  const limits: Record<string, number> = {};
  const next: CartItem[] = [];
  for (const item of items) {
    const line = byKey.get(keyOf(item));
    if (!line) {
      next.push(item);
      continue;
    }
    const variant = variantLabel(item.color, item.size);
    const label = variant ? `${item.name} (${variant})` : item.name;
    if (line.available <= 0) {
      notices.push(`${label} has sold out, so we took it out of your bag.`);
      continue;
    }
    limits[keyOf(item)] = line.available;
    const quantity = Math.min(item.quantity, line.available);
    if (quantity < item.quantity) {
      notices.push(`Only ${line.available} left of ${label}, so your bag now has ${quantity}.`);
    }
    const priceCents = line.priceCents ?? item.priceCents;
    if (priceCents !== item.priceCents) notices.push(`${item.name} is now ${formatPrice(priceCents)}.`);
    next.push({ ...item, quantity, priceCents, name: line.name ?? item.name, slug: line.slug ?? item.slug, image: line.image ?? item.image });
  }
  return { items: next, notices, limits };
}
