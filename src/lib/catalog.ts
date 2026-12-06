// Product variant helpers (colours, sizes, tags). Used on both server and
// client — keep this file pure (no Prisma, no Node APIs).
import { site } from "./site";

export type ColorOption = { name: string; hex: string; image: string };

/** Shape of any product record we read variants from (Prisma Json columns). */
export type VariantSource = {
  image: string;
  colors?: unknown;
  sizeOptions?: unknown;
  tags?: unknown;
};

export const ONE_SIZE = "One Size";

export function parseColors(raw: unknown): ColorOption[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (c): c is { name: string; hex?: unknown; image?: unknown } =>
        Boolean(c) && typeof (c as { name?: unknown }).name === "string" && (c as { name: string }).name.trim() !== ""
    )
    .map((c) => ({
      name: c.name.trim(),
      hex: typeof c.hex === "string" && /^#[0-9a-fA-F]{6}$/.test(c.hex) ? c.hex : "#cccccc",
      image: typeof c.image === "string" && c.image.startsWith("/") ? c.image : "",
    }));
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
  return colors.length ? colors : [{ name: "", hex: "#cccccc", image: p.image }];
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

/** Human description of a cart line's variant, e.g. "Blush · 34B". */
export function variantLabel(color: string, size: string): string {
  return [color, size === ONE_SIZE ? "" : size].filter(Boolean).join(" · ");
}

/** Validates a requested size/colour against a product's real options. */
export function isValidVariant(p: VariantSource, size: string, color: string): boolean {
  const sizeOk = sizesFor(p).includes(size);
  const colors = parseColors(p.colors);
  const colorOk = colors.length === 0 ? color === "" : colors.some((c) => c.name === color);
  return sizeOk && colorOk;
}
