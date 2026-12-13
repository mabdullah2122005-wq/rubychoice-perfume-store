// Shop filtering, shared by the /shop pages (server render) and
// /api/products (infinite scroll), so both always agree.
import type { Prisma } from "@prisma/client";
import { site } from "./site";
import type { CollectionFilter } from "./collections";

export type ShopQuery = {
  q: string;
  category: string;
  style: string;
  tag: string;
  size: string;
  color: string;
  sale: boolean;
  /** Price band key from PRICE_RANGES, or "". */
  price: string;
  /** Only products that can be ordered now. */
  inStock: boolean;
  sort: string;
};

export const SORTS = [
  { value: "popular", label: "Most popular" },
  { value: "new", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

/** Price bands for the shop filter (paisa; max is inclusive). */
export const PRICE_RANGES = [
  { value: "under-1500", label: "Under Rs 1,500", max: 149_999 },
  { value: "1500-3000", label: "Rs 1,500 – 3,000", min: 150_000, max: 300_000 },
  { value: "over-3000", label: "Over Rs 3,000", min: 300_001 },
] as const satisfies readonly { value: string; label: string; min?: number; max?: number }[];

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

function get(params: ParamSource, key: string): string {
  const v = params instanceof URLSearchParams ? params.get(key) : params[key];
  return typeof v === "string" ? v.trim().slice(0, 80) : "";
}

/** Reads user-controlled filters from the URL, then applies a collection preset. */
export function parseShopQuery(params: ParamSource, preset: CollectionFilter = {}): ShopQuery {
  const category = preset.category ?? get(params, "category");
  const tag = preset.tag ?? get(params, "tag");
  const sort = get(params, "sort");
  return {
    q: get(params, "q"),
    category: (site.categories as readonly string[]).includes(category) ? category : "",
    style: preset.style ?? get(params, "style"),
    tag: site.tags.some((t) => t.slug === tag) ? tag : "",
    size: get(params, "size"),
    color: site.colorFamilies.some((c) => c.name === get(params, "color")) ? get(params, "color") : "",
    sale: preset.sale ?? get(params, "sale") === "1",
    price: PRICE_RANGES.some((r) => r.value === get(params, "price")) ? get(params, "price") : "",
    inStock: get(params, "stock") === "in",
    sort: SORTS.some((s) => s.value === sort) ? sort : "popular",
  };
}

export function buildWhere(f: ShopQuery): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [{ published: true }];
  if (f.category) and.push({ category: f.category });
  if (f.style) and.push({ style: f.style });
  // Json @> containment: exact element match (so "padded" ≠ "non-padded").
  if (f.tag) and.push({ tags: { array_contains: [f.tag] } });
  if (f.size) and.push({ sizeOptions: { array_contains: [f.size] } });
  if (f.color) {
    const names = [f.color, ...(site.colorAliases[f.color] ?? [])];
    and.push({ OR: names.map((name) => ({ colors: { array_contains: [{ name }] } })) });
  }
  if (f.sale) and.push({ compareAtCents: { not: null } });
  if (f.inStock) and.push({ stock: { gt: 0 } });
  const band: { min?: number; max?: number } | undefined = PRICE_RANGES.find((r) => r.value === f.price);
  if (band) and.push({ priceCents: { ...(band.min ? { gte: band.min } : {}), ...(band.max ? { lte: band.max } : {}) } });
  if (f.q) {
    // mode: "insensitive" — Postgres LIKE is case-sensitive by default.
    and.push({
      OR: [
        { name: { contains: f.q, mode: "insensitive" } },
        { tagline: { contains: f.q, mode: "insensitive" } },
        { category: { contains: f.q, mode: "insensitive" } },
        { style: { contains: f.q, mode: "insensitive" } },
        { fabric: { contains: f.q, mode: "insensitive" } },
        { description: { contains: f.q, mode: "insensitive" } },
      ],
    });
  }
  return { AND: and };
}

export function buildOrderBy(sort: string): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc":
      return [{ priceCents: "asc" }];
    case "price-desc":
      return [{ priceCents: "desc" }];
    case "new":
      return [{ createdAt: "desc" }];
    default:
      // "popular": featured first, then most-reviewed, then newest.
      return [{ featured: "desc" }, { reviews: { _count: "desc" } }, { createdAt: "desc" }];
  }
}

/** Fields every product card needs — keep in sync with ProductCardData. */
export const cardSelect = {
  id: true,
  slug: true,
  name: true,
  tagline: true,
  category: true,
  style: true,
  priceCents: true,
  compareAtCents: true,
  stock: true,
  image: true,
  colors: true,
  images: true,
  sizeOptions: true,
  soldOut: true,
  tags: true,
  featured: true,
  createdAt: true,
  reviews: { select: { rating: true } },
} satisfies Prisma.ProductSelect;

/** Query-string for /api/products that reproduces the same result set. */
export function toApiParams(f: ShopQuery): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.category) p.set("category", f.category);
  if (f.style) p.set("style", f.style);
  if (f.tag) p.set("tag", f.tag);
  if (f.size) p.set("size", f.size);
  if (f.color) p.set("color", f.color);
  if (f.sale) p.set("sale", "1");
  if (f.price) p.set("price", f.price);
  if (f.inStock) p.set("stock", "in");
  if (f.sort !== "popular") p.set("sort", f.sort);
  return p;
}
