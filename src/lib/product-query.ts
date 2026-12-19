// Shop filtering, shared by the /shop pages (server render) and
// /api/products (infinite scroll), so both always agree.
import type { Prisma } from "@prisma/client";
import { site, type TagSlug } from "./site";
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

/** `looseSearch`: any search word may match instead of all (fallback when nothing matches). */
export function buildWhere(f: ShopQuery, { looseSearch = false } = {}): Prisma.ProductWhereInput {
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
    const search = searchWhere(f.q);
    if (looseSearch && search.length > 1) and.push({ OR: search });
    else and.push(...search);
  }
  return { AND: and };
}

// ─── Search ───────────────────────────────────────────────────────────────
// Shoppers type all sorts of things ("brazier", "night suit", "panty for
// girls", "black padded bra 34b"). The search splits the words: product-type
// words (bra, panty, nighty, pajama…) widen the search (any of them), every
// other word narrows it (colour, size, tag, or text that contains it), and
// filler words ("ladies", "price", "online") are ignored.

const tagWhere = (slug: TagSlug): Prisma.ProductWhereInput => ({ tags: { array_contains: [slug] } });

/** Product-type words: any one of them matches. */
const TYPE_WORDS: [RegExp, Prisma.ProductWhereInput][] = [
  [/^(bras?|brassieres?|bra'?s|braz+i?ers?|brazers?|bareer)$/, { category: "Bras" }],
  [/^(pant(y|ie|ies|ys)|underwears?|knickers?|briefs?|undies|chaddi)$/, { category: "Panties" }],
  [/^(nightys?|nighties?|nightie|nightgowns?|gowns?|nightdress(es)?|sleepwear|nightwear|nightsuits?)$/, { category: "Nightwear" }],
  [/^(pajamas?|pyjamas?|pjs?|loungewear)$/, { style: "Pyjama Set" }],
  [/^(shapers?|shapewear|bodyshapers?)$/, { category: "Shapewear" }],
  [/^(camis?|camisoles?|slips?|vests?)$/, { category: "Camisoles & Slips" }],
  [/^(bralettes?)$/, { style: "Bralette" }],
];

/** Words that narrow by tag or style instead of text. */
const ATTRIBUTE_WORDS: [RegExp, Prisma.ProductWhereInput][] = [
  [/^(push-?ups?|pushups?)$/, { style: "Push-Up Bra" }],
  [/^(sports?|gym|workout|yoga|running)$/, { OR: [{ style: "Sports Bra" }, { name: { contains: "sport", mode: "insensitive" } }] }],
  [/^(girls?|teens?|teenagers?|beginners?|training|school|first|kids?)$/, tagWhere("teen")],
  [/^(bridal|brides?|dulhan|wedding|honeymoon|trousseau|shaadi)$/, tagWhere("bridal")],
  [/^(wireless|wirefree|wire-free|non-wired|nonwired|without-wire)$/, tagWhere("wire-free")],
  [/^(underwired?|underwire|wired)$/, tagWhere("underwired")],
  [/^(non-padded|nonpadded|unpadded|unlined)$/, tagWhere("non-padded")],
  [/^(padded|padding|foam|moulded|molded)$/, tagWhere("padded")],
  [/^(seamless|no-show|noshow|invisible)$/, tagWhere("seamless")],
  [/^(plus-size|plussize|plus|big|large|xxl)$/, { OR: [tagWhere("plus-size"), { sizeOptions: { array_contains: ["XXL"] } }] }],
  [/^(minimi[sz]ers?|minimi[sz]ing)$/, { style: "Minimiser Bra" }],
  [/^(front-open|front-opening|front-button|front-zip|front)$/, { OR: [{ style: "Front-Open Bra" }, { name: { contains: "front", mode: "insensitive" } }] }],
  [/^(t-shirt|tshirt|everyday|daily)$/, { OR: [{ style: "T-Shirt Bra" }, tagWhere("everyday")] }],
  [/^(full-coverage|coverage|full)$/, { style: "Full-Coverage Bra" }],
  [/^(maternity|nursing|feeding|pregnancy)$/, tagWhere("maternity")],
];

/** Ignored: they describe the whole shop ("ladies undergarments price"). */
const FILLER = new Set(
  "ladies lady women womens woman female for in of and with the a buy online price prices pakistan pk rs best new cheap sale size sizes set sets suit suits lingerie undergarment undergarments innerwear inner intimates intimate".split(" ")
);

// Two-word phrases that mean one thing.
const PHRASES: [RegExp, string][] = [
  // "bra size 36", "band 34 cup b", "34 b": a band number, or band + cup.
  [/\b(sizes?|band|cup)\b(?=\s*:?\s*(\d{2}|[a-g]{1,2})\b)/g, " "],
  [/\b(\d{2})\s+(size|band|number|no)\b/g, "$1"],
  [/\b([2-5]\d)[\s/-]+(aa|a|b|c|dd|d|e|f|g)\b/g, "$1$2"],
  [/\bnight\s*(suits?|dress(es)?|gowns?|wear)\b/g, "nightwear"],
  [/\bpush\s+ups?\b/g, "push-up"],
  [/\bnon\s+padded\b/g, "non-padded"],
  [/\bnon\s+wired\b|\bwire\s+free\b|\bwithout\s+wire\b|\bno\s+wire\b/g, "wire-free"],
  [/\bplus\s+size\b|\bbig\s+size\b|\blarge\s+size\b/g, "plus-size"],
  [/\bfront\s+(open(ing)?|button|zip)\b/g, "front-open"],
  [/\bt\s+shirt\b/g, "t-shirt"],
  [/\bfull\s+coverage\b/g, "full-coverage"],
  [/\bbody\s+shapers?\b/g, "shaper"],
  [/\bno\s+show\b/g, "no-show"],
  [/\bfree\s+size\b/g, "freesize"],
];

const COLOUR_WORDS = new Map<string, string[]>(
  site.colorFamilies.flatMap((c) => {
    const names = [c.name, ...(site.colorAliases[c.name] ?? [])];
    return names.map((n) => [n.toLowerCase(), names] as [string, string[]]);
  })
);
const LETTER_SIZES = new Set(["xs", "s", "m", "l", "xl", "xxl", "3xl", "4xl", "5xl"]);

const textWhere = (word: string): Prisma.ProductWhereInput => {
  // mode: "insensitive" — Postgres LIKE is case-sensitive by default.
  const c = { contains: word, mode: "insensitive" as const };
  return { OR: [{ name: c }, { tagline: c }, { category: c }, { style: c }, { fabric: c }, { description: c }] };
};

/** Conditions (all must hold) for a search box query. */
export function searchWhere(q: string): Prisma.ProductWhereInput[] {
  let text = q.toLowerCase().replace(/[’`]/g, "'");
  for (const [re, to] of PHRASES) text = text.replace(re, to);
  const words = text
    .split(/[^a-z0-9'-]+/)
    .map((w) => w.replace(/'s$|'/g, "").replace(/^-+|-+$/g, ""))
    .filter((w) => w && !FILLER.has(w) && !/^\d{3,}$/.test(w))
    .slice(0, 6);

  const types: Prisma.ProductWhereInput[] = [];
  const and: Prisma.ProductWhereInput[] = [];
  for (const w of words) {
    const type = TYPE_WORDS.find(([re]) => re.test(w));
    if (type) {
      types.push(type[1], textWhere(w));
      continue;
    }
    if (/^\d{2}[a-z]{1,2}$/.test(w)) {
      and.push({ sizeOptions: { array_contains: [w.toUpperCase()] } });
      continue;
    }
    // A band on its own ("36"): any cup in that band.
    if (/^[2-5]\d$/.test(w)) {
      and.push({ OR: site.sizeChoices.cups.map((cup) => ({ sizeOptions: { array_contains: [`${w}${cup}`] } })) });
      continue;
    }
    if (LETTER_SIZES.has(w) && !ATTRIBUTE_WORDS.some(([re]) => re.test(w))) {
      and.push({ sizeOptions: { array_contains: [w.toUpperCase()] } });
      continue;
    }
    if (w === "freesize") {
      and.push({ sizeOptions: { array_contains: ["Free Size"] } });
      continue;
    }
    const stem = w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : "";
    // A colour means the piece comes in it (or is named after it). Not "any text
    // with these letters": "red" is inside "embroidered" and "layered".
    const colours = COLOUR_WORDS.get(w) ?? (stem ? COLOUR_WORDS.get(stem) : undefined);
    if (colours) {
      and.push({
        OR: [
          ...colours.map((name) => ({ colors: { array_contains: [{ name }] } })),
          { name: { startsWith: `${w} `, mode: "insensitive" } },
          { name: { contains: ` ${w}`, mode: "insensitive" } },
        ],
      });
      continue;
    }
    const or: Prisma.ProductWhereInput[] = [textWhere(w)];
    if (stem) or.push(textWhere(stem));
    const attr = ATTRIBUTE_WORDS.find(([re]) => re.test(w));
    if (attr) or.push(attr[1]);
    // "padded" must not match "non-padded" through the text.
    and.push(w === "padded" && attr ? attr[1] : { OR: or });
  }
  if (types.length) and.push({ OR: types });
  return and;
}

export function buildOrderBy(sort: string): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    // Ties end on the id: pages are fetched one by one, and products with the
    // same price must not swap places between two of them.
    case "price-asc":
      return [{ priceCents: "asc" }, { createdAt: "desc" }, { id: "asc" }];
    case "price-desc":
      return [{ priceCents: "desc" }, { createdAt: "desc" }, { id: "asc" }];
    case "new":
      return [{ createdAt: "desc" }, { id: "asc" }];
    default:
      // "popular": featured first, then most-reviewed, then newest.
      return [{ featured: "desc" }, { reviews: { _count: "desc" } }, { createdAt: "desc" }, { id: "asc" }];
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
