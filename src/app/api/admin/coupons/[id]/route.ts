import { NextRequest, NextResponse, after } from "next/server";
import { actorOf, recordActivity } from "@/lib/activity";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { couponUpdateSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";

type Props = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Props) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const admin = await staffFor("discounts");
    if (!admin) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const body = await readJson(request);
    const parsed = couponUpdateSchema.safeParse(body);
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const existing = await db.coupon.findUnique({ where: { id } });
    if (!existing) return jsonError("Coupon not found.", 404);

    const coupon = await db.coupon.update({
      where: { id },
      data: { active: parsed.data.active },
    });
    if (existing.active !== coupon.active) {
      after(() =>
        recordActivity({
          area: "discounts",
          kind: "COUPON_TOGGLE",
          notify: "store",
          title: `Discount code ${coupon.code} switched ${coupon.active ? "on" : "off"}`,
          href: "/admin/coupons",
          actor: actorOf(admin),
        })
      );
    }
    return NextResponse.json({ coupon });
  } catch (error) {
    console.error("coupon update failed:", error);
    return jsonError("Could not update coupon.", 500);
  }
}

export async function DELETE(request: NextRequest, { params }: Props) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const admin = await staffFor("discounts");
    if (!admin) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const existing = await db.coupon.findUnique({ where: { id } });
    if (!existing) return jsonError("Coupon not found.", 404);

    await db.coupon.delete({ where: { id } });
    after(() =>
      recordActivity({
        area: "discounts",
        kind: "COUPON_DELETE",
        notify: "store",
        title: `Discount code ${existing.code} deleted`,
        href: "/admin/coupons",
        actor: actorOf(admin),
      })
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("coupon delete failed:", error);
    return jsonError("Could not delete coupon.", 500);
  }
}
