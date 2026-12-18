import { db } from "./db";

// Customers' hearted products for the back office ("Customer wishlist" on the
// admin home). Rows are written by api/wishlist.

export type WishlistProduct = {
  id: string;
  name: string;
  image: string;
  priceCents: number;
  stock: number;
  published: boolean;
  /** Different customers who saved it (one person on two devices counts once). */
  customers: number;
  guests: number;
  /** Signed-in customers, newest first. Empty unless `names` was allowed. */
  people: { name: string; email: string }[];
  /** The owner or staff saved it too (never counted as a customer). */
  team: boolean;
  lastSavedAt: Date;
};

export type CustomerWishlist = { products: WishlistProduct[]; saves: number };

/** Saved products, most customers first. `names` = may see who saved them. */
export async function getCustomerWishlist({ names }: { names: boolean }): Promise<CustomerWishlist> {
  const rows = await db.favourite.findMany({
    orderBy: { createdAt: "desc" },
    take: 5000,
    select: {
      visitorId: true,
      productId: true,
      createdAt: true,
      user: { select: { id: true, name: true, email: true, role: true } },
    },
  });
  if (rows.length === 0) return { products: [], saves: 0 };

  const products = await db.product.findMany({
    where: { id: { in: [...new Set(rows.map((r) => r.productId))] } },
    select: { id: true, name: true, image: true, priceCents: true, stock: true, published: true },
  });

  const byId = new Map<string, WishlistProduct>(
    products.map((p) => [p.id, { ...p, customers: 0, guests: 0, people: [], team: false, lastSavedAt: new Date(0) }])
  );
  const counted = new Set<string>();
  for (const row of rows) {
    const p = byId.get(row.productId);
    if (!p) continue;
    if (row.createdAt > p.lastSavedAt) p.lastSavedAt = row.createdAt;
    if (row.user && row.user.role !== "CUSTOMER") {
      p.team = true;
      continue;
    }
    const key = `${row.productId}|${row.user?.id ?? row.visitorId}`;
    if (counted.has(key)) continue;
    counted.add(key);
    p.customers += 1;
    if (!row.user) p.guests += 1;
    else if (names) p.people.push({ name: row.user.name, email: row.user.email });
  }

  const list = [...byId.values()].sort(
    (a, b) => b.customers - a.customers || b.lastSavedAt.getTime() - a.lastSavedAt.getTime()
  );
  return { products: list, saves: counted.size };
}
