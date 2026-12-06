import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { autoDiscountUpdateSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

// Switch an automatic discount on/off.
export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    if (!(await staffFor("discounts"))) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const parsed = autoDiscountUpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const result = await db.automaticDiscount.updateMany({ where: { id }, data: { active: parsed.data.active } });
    if (result.count === 0) return jsonError("Discount not found.", 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("auto discount update failed:", error);
    return jsonError("Could not update the discount.", 500);
  }
}

// Delete it. Past orders keep their discount name and amount.
export async function DELETE(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    if (!(await staffFor("discounts"))) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const result = await db.automaticDiscount.deleteMany({ where: { id } });
    if (result.count === 0) return jsonError("Discount not found.", 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("auto discount delete failed:", error);
    return jsonError("Could not delete the discount.", 500);
  }
}
