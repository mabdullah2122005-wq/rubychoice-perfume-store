import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { autoDiscountSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";

// Create an automatic discount (applied in the cart with no code).
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    if (!(await staffFor("discounts"))) return jsonError("You don't have access to this.", 403);

    const parsed = autoDiscountSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const d = parsed.data;

    const discount = await db.automaticDiscount.create({
      data: {
        name: d.name,
        kind: d.kind,
        value: d.value,
        minQuantity: d.minQuantity,
        minSubtotalCents: d.minSubtotalCents,
        combinesWithCoupons: d.combinesWithCoupons,
        active: d.active,
        startsAt: d.startsAt ?? null,
        endsAt: d.endsAt ?? null,
      },
    });
    return NextResponse.json({ discount }, { status: 201 });
  } catch (error) {
    console.error("auto discount create failed:", error);
    return jsonError("Could not create the discount.", 500);
  }
}
