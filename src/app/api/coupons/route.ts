import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { priceDiscounts } from "@/lib/pricing";
import { couponPreviewSchema } from "@/lib/validation";
import { csrfGuard, getClientIp, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { isValidVariant } from "@/lib/catalog";

// "Apply code" preview for the checkout page. Computes the discount from
// catalog prices; checkout revalidates everything again when the order is
// actually placed. Also reports whether the code is beaten by (or stacks
// with) an automatic discount.
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    if (!rateLimit(`coupon:${getClientIp(request)}`, 20, 10 * 60 * 1000)) {
      return jsonError("Too many attempts — try again in a few minutes.", 429);
    }

    const body = await readJson(request);
    const parsed = couponPreviewSchema.safeParse(body);
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const productIds = [...new Set(parsed.data.items.map((i) => i.id))];
    const products = await db.product.findMany({
      where: { id: { in: productIds }, published: true },
      select: { id: true, priceCents: true, image: true, colors: true, sizeOptions: true },
    });
    const productById = new Map(products.map((p) => [p.id, p]));
    if (products.length !== productIds.length) {
      return jsonError("Some items are no longer available. Please refresh your cart.", 409);
    }
    let subtotalCents = 0;
    let quantity = 0;
    for (const item of parsed.data.items) {
      const product = productById.get(item.id);
      if (!product || !isValidVariant(product, item.size, item.color)) {
        return jsonError("Some items are no longer available. Please refresh your cart.", 409);
      }
      subtotalCents += product.priceCents * Math.min(10, item.quantity);
      quantity += Math.min(10, item.quantity);
    }

    const priced = await priceDiscounts({ subtotalCents, quantity, couponCode: parsed.data.code });
    if (!priced.coupon) return jsonError(priced.couponError ?? "That discount code is not valid.", priced.couponBeaten ? 409 : 404);

    return NextResponse.json({
      code: priced.coupon.code,
      discountCents: priced.couponCents,
      // The automatic discount that still applies alongside it (if any).
      auto: priced.auto ? { name: priced.auto.rule.name, cents: priced.auto.cents } : null,
    });
  } catch (error) {
    console.error("coupon preview failed:", error);
    return jsonError("Could not check that code — please try again.", 500);
  }
}
