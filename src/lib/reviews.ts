// Review trust signals: "Verified buyer" badges and the store-wide rating.
import { db } from "./db";

/** Order statuses that show the customer really bought the item. */
const BOUGHT_STATUSES = ["CONFIRMED", "PAID", "SHIPPED", "DELIVERED"];

type ReviewRef = { id: string; userId: string | null; productId: string };

/**
 * Ids of reviews written by a signed-in customer who has an order for that
 * product (not pending, not cancelled) — placed while signed in, or as a
 * guest with the account's email. Guest reviews can't be verified.
 */
export async function verifiedReviewIds(reviews: ReviewRef[]): Promise<Set<string>> {
  const userIds = [...new Set(reviews.map((r) => r.userId).filter((u): u is string => Boolean(u)))];
  if (userIds.length === 0) return new Set();
  const users = await db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, email: true } });
  // Order and account emails are both stored lower-cased (lib/validation.ts).
  const userByEmail = new Map(users.map((u) => [u.email.toLowerCase(), u.id]));
  const items = await db.orderItem.findMany({
    where: {
      productId: { in: [...new Set(reviews.map((r) => r.productId))] },
      order: {
        status: { in: BOUGHT_STATUSES },
        OR: [{ userId: { in: userIds } }, { email: { in: [...userByEmail.keys()] } }],
      },
    },
    select: { productId: true, order: { select: { userId: true, email: true } } },
  });
  const bought = new Set<string>();
  for (const item of items) {
    const byAccount = item.order.userId;
    const byEmail = userByEmail.get(item.order.email.toLowerCase());
    if (byAccount) bought.add(`${byAccount}:${item.productId}`);
    if (byEmail) bought.add(`${byEmail}:${item.productId}`);
  }
  return new Set(reviews.filter((r) => r.userId && bought.has(`${r.userId}:${r.productId}`)).map((r) => r.id));
}

/** Average rating and review count across every published product. */
export async function storeRating(): Promise<{ average: number; count: number }> {
  const agg = await db.review.aggregate({
    where: { product: { published: true } },
    _avg: { rating: true },
    _count: { _all: true },
  });
  return { average: agg._avg.rating ?? 0, count: agg._count._all };
}

/** Headline the store score only once it's based on enough reviews and helps (4.0+). */
export function showStoreScore(rating: { average: number; count: number }): boolean {
  return rating.count >= 5 && rating.average >= 4;
}
