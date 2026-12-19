import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cartCheckSchema } from "@/lib/validation";
import { csrfGuard, getClientIp, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { availableFor } from "@/lib/inventory";
import { imageFor, isValidVariant, isVariantSoldOut } from "@/lib/catalog";

const MAX_QTY = 10;

/**
 * Today's price and stock for the lines in a shopper's bag. The bag lives in
 * the browser and can be days old, so CartProvider asks this whenever it
 * opens or changes: what it shows is then what checkout charges and accepts.
 * Reads only. `available` is capped at the most one line can hold.
 */
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    if (!rateLimit(`cart:${getClientIp(request)}`, 240, 10 * 60 * 1000)) {
      return jsonError("Too many requests.", 429);
    }
    const parsed = cartCheckSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const { items } = parsed.data;

    const products = await db.product.findMany({
      where: { id: { in: [...new Set(items.map((i) => i.id))] }, published: true },
      select: { id: true, slug: true, name: true, priceCents: true, image: true, colors: true, sizeOptions: true, soldOut: true, stock: true },
    });
    const byId = new Map(products.map((p) => [p.id, p]));
    const left = await availableFor(
      db,
      items.map((i) => ({ productId: i.id, size: i.size, color: i.color }))
    );

    const lines = items.map((item, i) => {
      const key = { id: item.id, size: item.size, color: item.color };
      const p = byId.get(item.id);
      if (!p || !isValidVariant(p, item.size, item.color)) return { ...key, available: 0 };
      const pieces = isVariantSoldOut(p, item.size, item.color) ? 0 : Math.min(p.stock, left[i] ?? p.stock);
      return {
        ...key,
        available: Math.max(0, Math.min(MAX_QTY, pieces)),
        slug: p.slug,
        name: p.name,
        priceCents: p.priceCents,
        image: imageFor(p, item.color),
      };
    });
    return NextResponse.json({ lines }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("cart check failed:", error);
    return jsonError("Could not check the bag.", 500);
  }
}
