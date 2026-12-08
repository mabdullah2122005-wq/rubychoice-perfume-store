import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { cardSelect } from "@/lib/product-query";
import { anyVariantLeft } from "@/lib/catalog";

// "Complete your order" picks for the cart drawer / cart page. Given the
// product ids already in the bag, returns up to 4 in-stock products —
// pieces that go with what's in the bag first (bra → panties, set →
// nightwear…), then best sellers — never more than 2 from one category.
// Public catalog data only, so it's CDN-cacheable per id list.

const COMPLEMENTS: Record<string, string[]> = {
  Bras: ["Panties", "Camisoles & Slips", "Bra & Panty Sets"],
  Panties: ["Bras", "Bra & Panty Sets", "Shapewear"],
  "Bra & Panty Sets": ["Nightwear", "Panties", "Camisoles & Slips"],
  Nightwear: ["Bra & Panty Sets", "Camisoles & Slips", "Panties"],
  Shapewear: ["Bras", "Panties", "Camisoles & Slips"],
  "Camisoles & Slips": ["Bras", "Panties", "Nightwear"],
};
const DEFAULT_ORDER = ["Panties", "Bras", "Bra & Panty Sets", "Nightwear", "Camisoles & Slips", "Shapewear"];
const ID = /^[a-z0-9]{8,40}$/i;
const LIMIT = 4;

export async function GET(request: NextRequest) {
  try {
    const ids = [
      ...new Set(
        (request.nextUrl.searchParams.get("ids") ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter((s) => ID.test(s))
      ),
    ].slice(0, 20);

    const [inBag, candidates] = await Promise.all([
      ids.length
        ? db.product.findMany({ where: { id: { in: ids } }, select: { category: true } })
        : Promise.resolve([]),
      db.product.findMany({
        where: { published: true, stock: { gt: 0 }, ...(ids.length ? { id: { notIn: ids } } : {}) },
        orderBy: [{ featured: "desc" }, { reviews: { _count: "desc" } }, { createdAt: "desc" }],
        take: 60,
        select: cardSelect,
      }),
    ]);

    // Complementary categories first, then the rest, the bag's own categories last.
    const bagCategories = new Set(inBag.map((p) => p.category));
    const order = [
      ...new Set([
        ...inBag.flatMap((p) => COMPLEMENTS[p.category] ?? []),
        ...DEFAULT_ORDER.filter((c) => !bagCategories.has(c)),
        ...DEFAULT_ORDER,
      ]),
    ];
    const rank = (category: string) => {
      const i = order.indexOf(category);
      return i === -1 ? order.length : i;
    };
    const sorted = candidates
      .filter(anyVariantLeft)
      .map((p, i) => ({ p, i }))
      .sort((a, b) => rank(a.p.category) - rank(b.p.category) || a.i - b.i)
      .map(({ p }) => p);

    const perCategory = new Map<string, number>();
    const picks: typeof candidates = [];
    for (const p of sorted) {
      const n = perCategory.get(p.category) ?? 0;
      if (n >= 2) continue;
      perCategory.set(p.category, n + 1);
      picks.push(p);
      if (picks.length === LIMIT) break;
    }
    return NextResponse.json(
      { products: interleave(picks) },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    console.error("recommendations failed:", error);
    return jsonError("Could not load suggestions.", 500);
  }
}

/** Keeps rank order but avoids two products of the same category in a row. */
function interleave<T extends { category: string }>(list: T[]): T[] {
  const rest = [...list];
  const out: T[] = [];
  while (rest.length) {
    const last = out[out.length - 1]?.category;
    const i = rest.findIndex((p) => p.category !== last);
    out.push(rest.splice(i === -1 ? 0 : i, 1)[0]);
  }
  return out;
}
