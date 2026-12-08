import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { orderStatusSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { dispatchOrderEmails } from "@/lib/email";
import { actorOf, recordActivity } from "@/lib/activity";
import { formatOrderNumber, formatPrice } from "@/lib/format";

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

    const target = await db.order.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!target) return jsonError("Order not found.", 404);

    const nextStatus = parsed.data.status;
    const data: {
      status: string;
      courierName?: string | null;
      trackingNumber?: string | null;
    } = { status: nextStatus };
    // Persist courier details when shipping.
    if (nextStatus === "SHIPPED") {
      if (parsed.data.courierName !== undefined) {
        data.courierName = parsed.data.courierName || null;
      }
      if (parsed.data.trackingNumber !== undefined) {
        data.trackingNumber = parsed.data.trackingNumber || null;
      }
    }

    const changed = nextStatus !== target.status;
    const courier = [data.courierName, data.trackingNumber].filter(Boolean).join(" ");
    const order = await db.order.update({
      where: { id },
      data: {
        ...data,
        // Timeline entry for every real status change (who and when).
        ...(changed
          ? {
              events: {
                create: {
                  kind: "STATUS",
                  message: `Status changed from ${target.status} to ${nextStatus}${nextStatus === "SHIPPED" && courier ? ` (${courier})` : ""}`,
                  actor: user.email,
                },
              },
            }
          : {}),
      },
      select: { id: true, status: true, courierName: true, trackingNumber: true, orderNumber: true, totalCents: true, shippingName: true },
    });

    // Email the customer only on real transitions into SHIPPED / DELIVERED
    // (not on a no-op re-save of the same status).
    if (changed) {
      // Everyone sees it in the feed; a cancellation is emailed to partners at once.
      after(() =>
        recordActivity({
          area: "orders",
          kind: `ORDER_${nextStatus}`,
          notify: "orders",
          quiet: nextStatus !== "CANCELLED",
          title: `Order ${formatOrderNumber(order.orderNumber)} ${nextStatus === "CANCELLED" ? "cancelled" : `marked ${nextStatus.toLowerCase()}`} (${formatPrice(order.totalCents)})`,
          body: `${order.shippingName}${nextStatus === "SHIPPED" && courier ? `\nCourier: ${courier}` : ""}`,
          href: `/admin/orders/${order.id}`,
          actor: actorOf(user),
        })
      );
      if (nextStatus === "SHIPPED") {
        after(() => dispatchOrderEmails(order.id, "shipped"));
      } else if (nextStatus === "DELIVERED") {
        after(() => dispatchOrderEmails(order.id, "delivered"));
      }
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error("order update failed:", error);
    return jsonError("Could not update order.", 500);
  }
}
