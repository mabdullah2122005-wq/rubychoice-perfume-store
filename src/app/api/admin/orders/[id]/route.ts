import { NextRequest, NextResponse, after } from "next/server";
import { revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { orderStatusSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { dispatchBackInStock, dispatchOrderEmails } from "@/lib/email";
import { OutOfStockError, orderStockLines, returnStock, takeStock } from "@/lib/inventory";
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
      select: {
        id: true,
        status: true,
        stockHeld: true,
        items: { select: { productId: true, size: true, color: true, quantity: true, name: true } },
      },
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

    // Stock follows the order (orders placed before stock tracking, with
    // stockHeld null, are left alone):
    //  - cancelled → its pieces go back into stock;
    //  - reopened, or an unpaid card/PayFast order marked paid/confirmed by
    //    hand → its pieces are taken out again (refused if they're gone).
    const lines = orderStockLines(target.items);
    const putBack = changed && nextStatus === "CANCELLED" && target.stockHeld === true;
    const takeOut =
      changed &&
      nextStatus !== "CANCELLED" &&
      target.stockHeld === false &&
      (target.status === "CANCELLED" || nextStatus !== "PENDING");
    let restocked: string[] = [];

    let order;
    try {
      order = await db.$transaction(async (tx) => {
        if (putBack) restocked = await returnStock(tx, lines);
        if (takeOut) await takeStock(tx, lines, { strict: true });
        const stockNote = putBack ? " · items put back in stock" : takeOut ? " · items taken out of stock" : "";
        return tx.order.update({
          where: { id },
          data: {
            ...data,
            ...(putBack ? { stockHeld: false } : takeOut ? { stockHeld: true } : {}),
            // Timeline entry for every real status change (who and when).
            ...(changed
              ? {
                  events: {
                    create: {
                      kind: "STATUS",
                      message: `Status changed from ${target.status} to ${nextStatus}${nextStatus === "SHIPPED" && courier ? ` (${courier})` : ""}${stockNote}`,
                      actor: user.email,
                    },
                  },
                }
              : {}),
          },
          select: { id: true, status: true, courierName: true, trackingNumber: true, orderNumber: true, totalCents: true, shippingName: true },
        });
      });
    } catch (error) {
      if (error instanceof OutOfStockError) {
        return jsonError(
          `Not enough stock to ${target.status === "CANCELLED" ? "reopen" : "confirm"} this order: ${error.label} has ${error.available} left. Add stock on the product page first.`,
          409
        );
      }
      throw error;
    }
    for (const productId of restocked) after(() => dispatchBackInStock(productId));
    if (putBack || takeOut) revalidateTag("catalog", "max");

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
