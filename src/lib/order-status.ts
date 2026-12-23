// One place for every order status change (server only): the admin order
// page, bulk "add tracking numbers", and the customer's own WhatsApp taps all
// come through changeOrderStatus(), so stock, the timeline, the activity feed
// and the customer's email/WhatsApp always follow the same rules.
import { after } from "next/server";
import { revalidateTag } from "next/cache";
import { db } from "./db";
import { dispatchBackInStock, dispatchOrderEmails, type OrderEmailKind } from "./email";
import { OutOfStockError, orderStockLines, returnStock, takeStock } from "./inventory";
import { recordActivity } from "./activity";
import { formatOrderNumber, formatPrice } from "./format";
import { findCourier } from "./couriers";
import type { OrderStatus } from "./site";

export class OrderChangeError extends Error {
  constructor(message: string, readonly httpStatus = 409) {
    super(message);
  }
}

export type OrderChange = {
  orderId: string;
  status: OrderStatus;
  /** undefined = keep what's saved; "" = clear. Saved while the order is (or becomes) SHIPPED. */
  courierName?: string;
  trackingNumber?: string;
  /** Staff email, "customer" or "system" (timeline). */
  actor: string;
  /** Name shown in the activity feed ("" = customer/system). */
  activityActor?: string;
  /** e.g. "on WhatsApp", added to the timeline line. */
  via?: string;
  /** Only change it while the order is in one of these (checked under the lock). */
  onlyFrom?: string[];
};

export type OrderChangeResult = {
  order: { id: string; orderNumber: number; status: string; courierName: string | null; trackingNumber: string | null; totalCents: number; shippingName: string };
  changed: boolean;
  trackingChanged: boolean;
};

/** The courier as it should be saved ("tcs" → "TCS"); unknown names are kept as typed. */
export function normaliseCourier(name: string): string {
  const trimmed = name.trim();
  return findCourier(trimmed)?.name ?? trimmed;
}

export async function changeOrderStatus(change: OrderChange): Promise<OrderChangeResult> {
  const { orderId, status: nextStatus, actor } = change;
  let restocked: string[] = [];
  let putBack = false;
  let takeOut = false;
  let previous = "";

  let result: OrderChangeResult;
  try {
    result = await db.$transaction(async (tx) => {
      // Lock the order row: two taps or two staff at once are handled one after the other.
      await tx.$executeRaw`SELECT 1 FROM "Order" WHERE id = ${orderId} FOR UPDATE`;
      const target = await tx.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          status: true,
          stockHeld: true,
          courierName: true,
          trackingNumber: true,
          items: { select: { productId: true, size: true, color: true, quantity: true, name: true } },
        },
      });
      if (!target) throw new OrderChangeError("Order not found.", 404);
      if (change.onlyFrom && !change.onlyFrom.includes(target.status)) {
        throw new OrderChangeError(`The order is already ${target.status.toLowerCase()}.`);
      }
      previous = target.status;

      const changed = nextStatus !== target.status;
      const data: { status: string; courierName?: string | null; trackingNumber?: string | null } = { status: nextStatus };
      if (nextStatus === "SHIPPED") {
        if (change.courierName !== undefined) data.courierName = change.courierName ? normaliseCourier(change.courierName) : null;
        if (change.trackingNumber !== undefined) data.trackingNumber = change.trackingNumber.trim() || null;
      }
      const courierAfter = data.courierName !== undefined ? data.courierName : target.courierName;
      const trackingAfter = data.trackingNumber !== undefined ? data.trackingNumber : target.trackingNumber;
      const trackingChanged =
        nextStatus === "SHIPPED" && (courierAfter !== target.courierName || trackingAfter !== target.trackingNumber);

      // Stock follows the order (orders placed before stock tracking, with
      // stockHeld null, are left alone):
      //  - cancelled → its pieces go back into stock;
      //  - reopened, or an unpaid card/PayFast order marked paid/confirmed by
      //    hand → its pieces are taken out again (refused if they're gone).
      const lines = orderStockLines(target.items);
      putBack = changed && nextStatus === "CANCELLED" && target.stockHeld === true;
      takeOut =
        changed &&
        nextStatus !== "CANCELLED" &&
        target.stockHeld === false &&
        (target.status === "CANCELLED" || nextStatus !== "PENDING");
      if (putBack) restocked = await returnStock(tx, lines);
      if (takeOut) await takeStock(tx, lines, { strict: true });

      const courierText = [courierAfter, trackingAfter].filter(Boolean).join(" ");
      const stockNote = putBack ? " · items put back in stock" : takeOut ? " · items taken out of stock" : "";
      const via = change.via ? ` ${change.via}` : "";
      const message = changed
        ? `Status changed from ${target.status} to ${nextStatus}${via}${nextStatus === "SHIPPED" && courierText ? ` (${courierText})` : ""}${stockNote}`
        : trackingChanged
          ? `Tracking updated: ${courierText || "removed"}`
          : "";

      const order = await tx.order.update({
        where: { id: orderId },
        data: {
          ...data,
          ...(putBack ? { stockHeld: false } : takeOut ? { stockHeld: true } : {}),
          ...(message ? { events: { create: { kind: "STATUS", message, actor } } } : {}),
        },
        select: { id: true, status: true, courierName: true, trackingNumber: true, orderNumber: true, totalCents: true, shippingName: true },
      });
      return { order, changed, trackingChanged };
    });
  } catch (error) {
    if (error instanceof OutOfStockError) {
      throw new OrderChangeError(
        `Not enough stock to ${previous === "CANCELLED" ? "reopen" : "confirm"} this order: ${error.label} has ${error.available} left. Add stock on the product page first.`
      );
    }
    throw error;
  }

  const { order, changed, trackingChanged } = result;
  for (const productId of restocked) after(() => dispatchBackInStock(productId));
  if (putBack || takeOut) revalidateTag("catalog", "max");

  if (changed) {
    const courier = [order.courierName, order.trackingNumber].filter(Boolean).join(" ");
    const byCustomer = actor === "customer";
    after(() =>
      recordActivity({
        area: "orders",
        kind: `ORDER_${nextStatus}`,
        notify: "orders",
        // Cancellations and customer confirmations reach the partners at once.
        quiet: nextStatus !== "CANCELLED" && !byCustomer,
        title: `Order ${formatOrderNumber(order.orderNumber)} ${
          nextStatus === "CANCELLED" ? "cancelled" : nextStatus === "CONFIRMED" && byCustomer ? "confirmed by the customer" : `marked ${nextStatus.toLowerCase()}`
        }${change.via ? ` ${change.via}` : ""} (${formatPrice(order.totalCents)})`,
        body: `${order.shippingName}${nextStatus === "SHIPPED" && courier ? `\nCourier: ${courier}` : ""}`,
        href: `/admin/orders/${order.id}`,
        actor: change.activityActor ?? "",
      })
    );
  }

  // The customer hears about real changes only (a re-save of the same status sends nothing).
  const email: OrderEmailKind | null = changed
    ? nextStatus === "CONFIRMED" && previous === "PENDING"
      ? "confirmed"
      : nextStatus === "PAID" && previous === "PENDING"
        ? "paid"
        : nextStatus === "SHIPPED"
          ? "shipped"
          : nextStatus === "DELIVERED"
            ? "delivered"
            : nextStatus === "CANCELLED"
              ? "cancelled"
              : null
    : trackingChanged && order.trackingNumber
      ? "tracking"
      : null;
  if (email) after(() => dispatchOrderEmails(order.id, email));

  // WhatsApp tracking message once there is a tracking number (sent when it's
  // set up; imported lazily: whatsapp.ts imports this file).
  if (order.status === "SHIPPED" && order.trackingNumber && (changed || trackingChanged)) {
    after(async () => {
      const { sendShippedUpdate } = await import("./whatsapp");
      await sendShippedUpdate(order.id);
    });
  }

  return result;
}
