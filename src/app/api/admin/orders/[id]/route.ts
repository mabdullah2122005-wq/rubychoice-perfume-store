import { NextRequest, NextResponse } from "next/server";
import { staffFor } from "@/lib/staff";
import { orderStatusSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { actorOf } from "@/lib/activity";
import { changeOrderStatus, OrderChangeError } from "@/lib/order-status";

// Status change from the admin order page (also courier + tracking number).
// The rules — stock, timeline, customer email/WhatsApp — live in
// src/lib/order-status.ts.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const user = await staffFor("orders");
    if (!user) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const body = await readJson(request);
    const parsed = orderStatusSchema.safeParse(body);
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const { order } = await changeOrderStatus({
      orderId: id,
      status: parsed.data.status,
      courierName: parsed.data.courierName,
      trackingNumber: parsed.data.trackingNumber,
      actor: user.email,
      activityActor: actorOf(user),
    });
    return NextResponse.json({ order });
  } catch (error) {
    if (error instanceof OrderChangeError) return jsonError(error.message, error.httpStatus);
    console.error("order update failed:", error);
    return jsonError("Could not update order.", 500);
  }
}
