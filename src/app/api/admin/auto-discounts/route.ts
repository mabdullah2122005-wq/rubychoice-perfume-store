import { NextRequest, NextResponse, after } from "next/server";
import { actorOf, recordActivity } from "@/lib/activity";
import { formatPrice } from "@/lib/format";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { autoDiscountSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";

// Create an automatic discount (applied in the cart with no code).
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("discounts");
    if (!user) return jsonError("You don't have access to this.", 403);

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
    after(() =>
      recordActivity({
        area: "discounts",
        kind: "AUTO_DISCOUNT_NEW",
        notify: "store",
        title: `New automatic discount: ${discount.name} (${discount.kind === "PERCENT" ? `${discount.value}% off` : `${formatPrice(discount.value)} off`})`,
        body: [discount.minQuantity ? `From ${discount.minQuantity} items` : "", discount.minSubtotalCents ? `On orders over ${formatPrice(discount.minSubtotalCents)}` : ""].filter(Boolean).join(" · "),
        href: "/admin/coupons",
        actor: actorOf(user),
      })
    );
    return NextResponse.json({ discount }, { status: 201 });
  } catch (error) {
    console.error("auto discount create failed:", error);
    return jsonError("Could not create the discount.", 500);
  }
}
