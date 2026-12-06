import type { Prisma } from "@prisma/client";
import { site } from "./site";

// Abandoned checkouts: the checkout form saves what a shopper has typed (once
// they give an email or phone) as a CheckoutDraft. If no order follows within
// an hour, it shows in /admin/checkouts so the shop can send a reminder.

/** A draft untouched for this long, with no order, counts as abandoned. */
export const ABANDON_AFTER_MS = 60 * 60 * 1000;
/** Drafts older than this are deleted (privacy: don't keep non-buyers' details). */
export const DRAFT_RETENTION_DAYS = 60;

export type DraftItem = {
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  color: string;
  quantity: number;
  priceCents: number;
};

export function draftItems(json: unknown): DraftItem[] {
  return Array.isArray(json) ? (json as DraftItem[]).filter((i) => i && typeof i.productId === "string") : [];
}

/** Abandoned (not recovered, reachable) drafts last touched within `days`. */
export function abandonedWhere(days = 30): Prisma.CheckoutDraftWhereInput {
  const now = Date.now();
  return {
    recoveredAt: null,
    updatedAt: { lte: new Date(now - ABANDON_AFTER_MS), gte: new Date(now - days * 24 * 60 * 60 * 1000) },
    OR: [{ email: { not: "" } }, { phone: { not: "" } }],
  };
}

/**
 * Link that restores the cart. The utm tags make recovered sales show up as
 * "Cart reminder" in Analytics → Sales by channel.
 */
export function recoverUrl(token: string, channel: "whatsapp" | "email") {
  return `${site.url}/checkout/recover/${token}?utm_source=cart-reminder&utm_medium=${channel}`;
}
