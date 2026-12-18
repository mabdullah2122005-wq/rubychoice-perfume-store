// Product variant helpers (colours, sizes, tags). Used on both server and
// client — keep this file pure (no Prisma, no Node APIs).
import { site } from "./site";

/** `image` is the colour's main photo; `images` are extra photos (back, detail…). */
export type ColorOption = { name: string; hex: string; image: string; images: string[] };

/** Shape of any product record we read variants from (Prisma Json columns). */
export type VariantSource = {
  image: string;
  colors?: unknown;
  sizeOptions?: unknown;
  tags?: unknown;
  soldOut?: unknown;
  /** Extra photos of a product without colours. */
  images?: unknown;
};

export const ONE_SIZE = "One Size";

export function parseColors(raw: unknown): ColorOption[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (c): c is { name: string; hex?: unknown; image?: unknown; images?: unknown } =>
        Boolean(c) && typeof (c as { name?: unknown }).name === "string" && (c as { name: string }).name.trim() !== ""
    )
    .map((c) => ({
      name: c.name.trim(),
      hex: typeof c.hex === "string" && /^#[0-9a-fA-F]{6}$/.test(c.hex) ? c.hex : "#cccccc",
      image: typeof c.image === "string" && c.image.startsWith("/") ? c.image : "",
      images: parseStringList(c.images).filter((s) => s.startsWith("/")),
    }));
}

/** All photos of one colour, main photo first (falls back to the product image). */
export function colorPhotos(c: ColorOption | undefined, productImage: string): string[] {
  return [...new Set([c?.image || productImage, ...(c?.images ?? [])])];
}

/**
 * The photo a product card fades to on hover: the chosen colour's 2nd photo,
 * else none (the card just zooms). Never another colour's photo: a shopper
 * who picked Black only sees black.
 */
export function hoverPhoto(colors: ColorOption[], colorIdx: number, productImage: string): string | null {
  const own = colorPhotos(colors[colorIdx], productImage);
  return own.length > 1 ? own[1] : null;
}

export function parseStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v !== "string") continue;
    const s = v.trim();
    if (s && !seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  }
  return out;
}

/** Sizes the shopper can pick. Products without sizes are "One Size". */
export function sizesFor(p: VariantSource): string[] {
  const sizes = parseStringList(p.sizeOptions);
  return sizes.length ? sizes : [ONE_SIZE];
}

/** Colour options; products without colours get one implicit option. */
export function colorsFor(p: VariantSource): ColorOption[] {
  const colors = parseColors(p.colors);
  return colors.length
    ? colors
    : [{ name: "", hex: "#cccccc", image: p.image, images: parseStringList(p.images).filter((s) => s.startsWith("/")) }];
}

/** Image to show for a colour (falls back to the product's main image). */
export function imageFor(p: VariantSource, colorName?: string): string {
  const c = parseColors(p.colors).find((x) => x.name === colorName);
  return c?.image || p.image;
}

export function tagsFor(p: VariantSource): string[] {
  return parseStringList(p.tags);
}

export function tagLabel(slug: string): string {
  return site.tags.find((t) => t.slug === slug)?.label ?? slug;
}

/** One feature per line (blank lines ignored). */
export function featureList(features: string): string[] {
  return features
    .split(/\r?\n/)
    .map((f) => f.replace(/^[-•·*]\s*/, "").trim())
    .filter(Boolean);
}

export function discountPercent(priceCents: number, compareAtCents: number | null | undefined): number {
  return compareAtCents && compareAtCents > priceCents
    ? Math.round(100 - (priceCents / compareAtCents) * 100)
    : 0;
}

/** A bra size ("34B") as its band and cup; null for every other size. */
export function splitBraSize(size: string): { band: string; cup: string } | null {
  const m = /^(\d{2,3})([A-Z]{1,3})$/.exec(size);
  return m ? { band: m[1], cup: m[2] } : null;
}

/** How a size is shown to people: "Band 34 · Cup B" for bra sizes, others as they are. */
export function sizeLabel(size: string): string {
  const bra = splitBraSize(size);
  return bra ? `Band ${bra.band} · Cup ${bra.cup}` : size;
}

/** Human description of a cart line's variant, e.g. "Blush · Band 34 · Cup B". */
export function variantLabel(color: string, size: string): string {
  return [color, size === ONE_SIZE ? "" : sizeLabel(size)].filter(Boolean).join(" · ");
}

/** Validates a requested size/colour against a product's real options. */
export function isValidVariant(p: VariantSource, size: string, color: string): boolean {
  const sizeOk = sizesFor(p).includes(size);
  const colors = parseColors(p.colors);
  const colorOk = colors.length === 0 ? color === "" : colors.some((c) => c.name === color);
  return sizeOk && colorOk;
}

// ---- Sold-out sizes -------------------------------------------------------
// Product.soldOut is a JSON list of "size|colour" keys with no stock left,
// worked out from the per-size stock (src/lib/inventory.ts). Sizes never
// contain "|" (validation.ts), so the first "|" splits the key. Colour is ""
// for products without colours.

export function variantKey(size: string, color: string): string {
  return `${size}|${color}`;
}

/** Sold-out keys as a Set for quick lookups. */
export function soldOutSet(raw: unknown): Set<string> {
  return new Set(parseStringList(raw).filter((k) => k.includes("|")));
}

/** Drops keys whose size or colour the product no longer has. */
export function cleanSoldOut(keys: string[], sizes: string[], colors: { name: string }[]): string[] {
  const sizeList = sizes.length ? sizes : [ONE_SIZE];
  const colorList = colors.length ? colors.map((c) => c.name) : [""];
  const valid = new Set(sizeList.flatMap((s) => colorList.map((c) => variantKey(s, c))));
  return [...new Set(keys)].filter((k) => valid.has(k));
}

/** True when this exact size + colour is sold out. */
export function isVariantSoldOut(p: VariantSource, size: string, color: string): boolean {
  return soldOutSet(p.soldOut).has(variantKey(size, color));
}

/** True when every size of this colour is sold out. */
export function colorSoldOut(sizes: string[], soldOut: Set<string>, color: string): boolean {
  return sizes.length > 0 && sizes.every((s) => soldOut.has(variantKey(s, color)));
}

/**
 * What has run out, for the admin lists: the colours with no size left, and
 * how many other sizes are at 0 in colours that still have some stock.
 */
export function stockGaps(p: VariantSource): { colors: ColorOption[]; sizes: number } {
  const sizes = sizesFor(p);
  const out = soldOutSet(p.soldOut);
  const all = colorsFor(p);
  const gone = all.filter((c) => c.name && colorSoldOut(sizes, out, c.name));
  const left = all.filter((c) => !gone.includes(c));
  return {
    colors: gone,
    sizes: left.reduce((n, c) => n + sizes.filter((s) => out.has(variantKey(s, c.name))).length, 0),
  };
}

/** True when the product, or at least one of its colours, is fully sold out. */
export function hasSoldOut(p: VariantSource & { stock: number }): boolean {
  return p.stock <= 0 || stockGaps(p).colors.length > 0;
}

/** True when at least one size/colour is not marked sold out (ignores stock). */
export function anyVariantLeft(p: VariantSource): boolean {
  const sizes = sizesFor(p);
  const out = soldOutSet(p.soldOut);
  return colorsFor(p).some((c) => !colorSoldOut(sizes, out, c.name));
}

/** Index of the first colour that still has a size left (0 if none do). */
export function firstAvailableColor(colors: { name: string }[], sizes: string[], soldOut: Set<string>): number {
  const i = colors.findIndex((c) => !colorSoldOut(sizes, soldOut, c.name));
  return i < 0 ? 0 : i;
}

// ---- Bra sizes as band + cup ---------------------------------------------

const CUP_ORDER = ["AA", "A", "B", "C", "D", "DD", "DDD", "E", "F", "FF", "G", "GG", "H"];

/** Sort key for cup letters: AA, A, B … H, then anything else. */
export function cupRank(cup: string): number {
  const i = CUP_ORDER.indexOf(cup);
  return i < 0 ? 100 + cup.charCodeAt(0) : i;
}

export type BraGrid = {
  bands: string[];
  cups: string[];
  /** "34" + "B" → "34B" when the product is made in that size. */
  sizeFor: (band: string, cup: string) => string | undefined;
};

/**
 * Splits bra sizes ("32B", "34C", …) into separate band and cup choices.
 * Returns null unless EVERY size is a bra size, so mixed lists stay as one
 * row of buttons.
 */
export function braGrid(sizes: string[]): BraGrid | null {
  if (sizes.length < 2) return null;
  const map = new Map<string, string>();
  const bands = new Set<string>();
  const cups = new Set<string>();
  for (const s of sizes) {
    const bra = splitBraSize(s);
    if (!bra) return null;
    bands.add(bra.band);
    cups.add(bra.cup);
    map.set(`${bra.band}|${bra.cup}`, s);
  }
  return {
    bands: [...bands].sort((a, b) => Number(a) - Number(b)),
    cups: [...cups].sort((a, b) => cupRank(a) - cupRank(b) || a.localeCompare(b)),
    sizeFor: (band, cup) => map.get(`${band}|${cup}`),
  };
}
