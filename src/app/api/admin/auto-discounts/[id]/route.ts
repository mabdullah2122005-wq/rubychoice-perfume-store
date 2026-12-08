import { NextRequest, NextResponse, after } from "next/server";
import { actorOf, recordActivity } from "@/lib/activity";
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
    const user = await staffFor("discounts");
    if (!user) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const parsed = autoDiscountUpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const result = await db.automaticDiscount.updateMany({ where: { id }, data: { active: parsed.data.active } });
    if (result.count === 0) return jsonError("Discount not found.", 404);
    const d = await db.automaticDiscount.findUnique({ where: { id }, select: { name: true } });
    after(() =>
      recordActivity({
        area: "discounts",
        kind: "AUTO_DISCOUNT_TOGGLE",
        notify: "store",
        title: `Automatic discount ${d?.name ?? ""} switched ${parsed.data.active ? "on" : "off"}`,
        href: "/admin/coupons",
        actor: actorOf(user),
      })
    );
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
    const user = await staffFor("discounts");
    if (!user) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const d = await db.automaticDiscount.findUnique({ where: { id }, select: { name: true } });
    const result = await db.automaticDiscount.deleteMany({ where: { id } });
    if (result.count === 0) return jsonError("Discount not found.", 404);
    after(() =>
      recordActivity({
        area: "discounts",
        kind: "AUTO_DISCOUNT_DELETE",
        notify: "store",
        title: `Automatic discount deleted: ${d?.name ?? ""}`,
        href: "/admin/coupons",
        actor: actorOf(user),
      })
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("auto discount delete failed:", error);
    return jsonError("Could not delete the discount.", 500);
  }
}
