// Shop pages that gather pieces by something the tags don't say: the fabric,
// the season or the size. Each group has one rule written twice, side by side:
// `test` for a product already in hand (menus, sitemap, the admin form's "shows
// on" list) and `where` for the database (the product grid). Keep them equal.
// The Prisma import is types only, so browser code can use this file too.
import type { Prisma } from "@prisma/client";
import { site } from "./site";

/** What decides which collection pages a product is on. */
export type PageFacts = {
  category: string;
  style: string;
  tags: readonly string[];
  onSale: boolean;
  fabric: string;
  description: string;
  sizes: readonly string[];
};

/** Bands from 40 up in any cup, and XXL or larger. */
const BIG_SIZES: string[] = [
  ...["40", "42", "44", "46"].flatMap((band) => site.sizeChoices.cups.map((cup) => `${band}${cup}`)),
  "XXL",
  "3XL",
  "4XL",
  "5XL",
];
const bigSizes = new Set(BIG_SIZES);

export function isBigSize(size: string): boolean {
  return bigSizes.has(size);
}

/** Warm nightwear: the description says so, or it has long sleeves or a warm fabric. Never satin, which isn't warm. */
const WINTER_WORDS = ["winter", "long-sleeve", "long sleeve", "velvet", "fleece", "flannel"];

const contains = (text: string) => ({ contains: text, mode: "insensitive" as const });

export const GROUPS = {
  satin: {
    test: (p) => p.category === "Nightwear" && /satin|silk/i.test(p.fabric),
    where: { category: "Nightwear", OR: [{ fabric: contains("satin") }, { fabric: contains("silk") }] },
  },
  winter: {
    test: (p) => {
      const text = `${p.fabric}\n${p.description}`.toLowerCase();
      return p.category === "Nightwear" && !/satin/i.test(p.fabric) && WINTER_WORDS.some((w) => text.includes(w));
    },
    where: {
      category: "Nightwear",
      NOT: { fabric: contains("satin") },
      OR: WINTER_WORDS.flatMap((w) => [{ fabric: contains(w) }, { description: contains(w) }]),
    },
  },
  "big-size": {
    test: (p) => p.tags.includes("plus-size") || p.sizes.some(isBigSize),
    where: {
      OR: [
        { tags: { array_contains: ["plus-size"] } },
        ...BIG_SIZES.map((s) => ({ sizeOptions: { array_contains: [s] } })),
      ],
    },
  },
} satisfies Record<string, { test: (p: PageFacts) => boolean; where: Prisma.ProductWhereInput }>;

export type GroupKey = keyof typeof GROUPS;

export function isGroup(key: string): key is GroupKey {
  return Object.hasOwn(GROUPS, key);
}
