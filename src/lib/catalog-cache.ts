// Cached catalog reads for the pre-built storefront pages (server only).
//
// Every read here is tagged "catalog". Product saves (admin), stock changes
// (orders, cancels — src/lib/inventory.ts) and new reviews call
// revalidateTag("catalog", "max"): the cached pages keep being served while
// a fresh copy is built in the background, so shoppers never wait on the
// database. The cache stores JSON, so Date fields come back as strings —
// the helpers below turn the ones the pages use back into Dates.
import { unstable_cache } from "next/cache";
import { db } from "./db";
import { collections, collectionsFor, type Collection } from "./collections";
import { buildOrderBy, buildWhere, cardSelect, parseShopQuery } from "./product-query";
import { parseStringList } from "./catalog";
import { storeRating, verifiedReviewIds } from "./reviews";

const HOUR = 3600;
const TAGS = { tags: ["catalog"], revalidate: HOUR };

/**
 * Number of published products on each collection page, by slug. One query
 * (not one per collection), matched with the shop-filter rules in
 * collectionsFor().
 */
export const getCollectionCounts = unstable_cache(
  async (): Promise<Record<string, number>> => {
    const rows = await db.product.findMany({
      where: { published: true },
      select: { category: true, style: true, tags: true, compareAtCents: true },
    });
    const counts: Record<string, number> = Object.fromEntries(collections.map((c) => [c.slug, 0]));
    for (const p of rows) {
      const on = collectionsFor({ category: p.category, style: p.style, tags: parseStringList(p.tags), onSale: p.compareAtCents != null });
      for (const c of on) counts[c.slug] += 1;
    }
    return counts;
  },
  ["collection-counts-v2"],
  TAGS
);

/** Collection pages that have nothing in them yet (hidden from menus, not indexed). */
export async function emptyCollectionSlugs(): Promise<string[]> {
  const counts = await getCollectionCounts();
  return Object.entries(counts)
    .filter(([, n]) => n === 0)
    .map(([slug]) => slug);
}

/** Slugs of every published product (pre-built at deploy). */
export const getPublishedSlugs = unstable_cache(
  async () => (await db.product.findMany({ where: { published: true }, select: { slug: true } })).map((p) => p.slug),
  ["published-slugs-v1"],
  TAGS
);

export const SHOP_PAGE_SIZE = 12;

const LETTER_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "One Size"];
function sizeSortKey(s: string): [number, number, string] {
  const bra = s.match(/^(\d{2})([A-Z]+)$/);
  if (bra) return [0, Number(bra[1]), bra[2]];
  const i = LETTER_ORDER.indexOf(s);
  return [1, i === -1 ? 99 : i, s];
}
function sortSizes(sizes: Iterable<string>): string[] {
  return [...new Set(sizes)].sort((a, b) => {
    const [ga, na, ca] = sizeSortKey(a);
    const [gb, nb, cb] = sizeSortKey(b);
    return ga - gb || na - nb || ca.localeCompare(cb);
  });
}

/**
 * First page of a shop / collection page in its default order (no filters),
 * plus every size sold there for the size filter. Filtered views are loaded
 * in the browser from /api/products.
 */
export const getShopPage = unstable_cache(
  async (collectionSlug: string | null) => {
    const collection: Collection | undefined = collections.find((c) => c.slug === collectionSlug);
    const query = parseShopQuery({}, collection?.filter);
    const where = buildWhere(query);
    const [products, total, sizeRows] = await Promise.all([
      db.product.findMany({ where, orderBy: buildOrderBy(query.sort), take: SHOP_PAGE_SIZE, select: cardSelect }),
      db.product.count({ where }),
      db.product.findMany({ where, select: { sizeOptions: true, priceCents: true } }),
    ]);
    return {
      products,
      total,
      sizes: sortSizes(sizeRows.flatMap((r) => parseStringList(r.sizeOptions))),
      /** Lowest price on the page (paisa), for "from Rs …" in the copy; null when empty. */
      priceFrom: sizeRows.length ? Math.min(...sizeRows.map((r) => r.priceCents)) : null,
    };
  },
  ["shop-page-v2"],
  TAGS
);

const readProductPage = unstable_cache(
  async (slug: string) => {
    const product = await db.product.findUnique({
      where: { slug },
      include: {
        reviews: {
          orderBy: { createdAt: "desc" },
          take: 20,
          // userId/productId feed the "verified buyer" check; the page only
          // passes on the fields it shows. The review form asks for the
          // shopper's own review separately (it's per visitor).
          select: {
            id: true,
            rating: true,
            title: true,
            body: true,
            authorName: true,
            createdAt: true,
            userId: true,
            productId: true,
          },
        },
      },
    });
    if (!product || !product.published) return null;
    // "Complete the look": same category first.
    const [related, storeReviewRows, rating] = await Promise.all([
      db.product.findMany({
        where: { published: true, id: { not: product.id }, category: product.category },
        take: 4,
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
        select: cardSelect,
      }),
      // "Loved by our customers": recent 4★+ reviews of other products.
      db.review.findMany({
        where: { rating: { gte: 4 }, productId: { not: product.id }, product: { published: true } },
        orderBy: { createdAt: "desc" },
        take: 8,
        include: { product: { select: { slug: true, name: true, image: true } } },
      }),
      storeRating(),
    ]);
    const verified = [...(await verifiedReviewIds([...product.reviews, ...storeReviewRows]))];
    return { product, related, storeReviewRows, rating, verified };
  },
  ["product-page-v1"],
  TAGS
);

/** Everything the product page shows, or null when it isn't published. */
export async function getProductPage(slug: string) {
  const data = await readProductPage(slug);
  if (!data) return null;
  return {
    ...data,
    product: {
      ...data.product,
      reviews: data.product.reviews.map((r) => ({ ...r, createdAt: new Date(r.createdAt) })),
    },
    verified: new Set(data.verified),
  };
}

/**
 * Photo for each homepage category tile: the newest featured product in that
 * collection (real product photos instead of stock pictures), or null.
 */
export const getCategoryPhotos = unstable_cache(
  async (slugs: string[]): Promise<Record<string, string | null>> => {
    const photos = await Promise.all(
      slugs.map(async (slug) => {
        const c = collections.find((x) => x.slug === slug);
        if (!c) return null;
        const p = await db.product.findFirst({
          where: buildWhere(parseShopQuery({}, c.filter)),
          orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
          select: { image: true },
        });
        return p?.image ?? null;
      })
    );
    return Object.fromEntries(slugs.map((s, i) => [s, photos[i]]));
  },
  ["category-photos-v1"],
  TAGS
);
