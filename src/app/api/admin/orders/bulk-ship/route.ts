import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { bulkShipSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { actorOf } from "@/lib/activity";
import { formatOrderNumber, parseOrderNumber } from "@/lib/format";
import { changeOrderStatus, normaliseCourier, OrderChangeError } from "@/lib/order-status";

// Admin → Orders → "Add tracking numbers": paste one order per line (order
// number + tracking number, in any order, separated by spaces, commas or a
// tab from Excel). Each order is marked SHIPPED and the customer gets the
// tracking email (+ WhatsApp when set up). dryRun = check only.
export const maxDuration = 60;

type Row = { line: number; text: string; order?: string; tracking?: string; ok: boolean; message: string };

function split(text: string): { orderNumber: number | null; orderToken: string | null; tracking: string | null } {
  const tokens = text.split(/[\s,;|]+/).map((t) => t.trim()).filter(Boolean);
  // "RC-482917" first; else the first token that is a real order code.
  let orderToken = tokens.find((t) => /^#?rc[-\s]?\d/i.test(t)) ?? null;
  if (!orderToken) orderToken = tokens.find((t) => parseOrderNumber(t) !== null) ?? null;
  const orderNumber = orderToken ? parseOrderNumber(orderToken) : null;
  // Not the customer's mobile number (courier sheets often have one): 03001234567 / 923001234567.
  const mobile = (t: string) => /^(\+?92|0)?3\d{9}$/.test(t.replace(/-/g, ""));
  const tracking = tokens.find((t) => t !== orderToken && /^[A-Za-z0-9-]{5,40}$/.test(t) && /\d/.test(t) && !mobile(t)) ?? null;
  return { orderNumber, orderToken, tracking };
}

export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("orders");
    if (!user) return jsonError("You don't have access to this.", 403);

    const parsed = bulkShipSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const { lines, dryRun } = parsed.data;
    const courierName = normaliseCourier(parsed.data.courierName);

    const rows: Row[] = [];
    const seen = new Set<number>();
    const texts = lines.split(/\r?\n/).map((t) => t.trim());
    if (texts.filter(Boolean).length > 200) return jsonError("Up to 200 lines at a time, please.", 400);

    for (const [i, text] of texts.entries()) {
      if (!text) continue;
      const row: Row = { line: i + 1, text: text.slice(0, 120), ok: false, message: "" };
      rows.push(row);
      const { orderNumber, tracking } = split(text);
      if (!orderNumber) {
        row.message = "No order number found (check every digit).";
        continue;
      }
      row.order = formatOrderNumber(orderNumber);
      if (!tracking) {
        row.message = "No tracking number found on this line.";
        continue;
      }
      row.tracking = tracking;
      if (seen.has(orderNumber)) {
        row.message = "This order is on another line too.";
        continue;
      }
      seen.add(orderNumber);
      const order = await db.order.findUnique({ where: { orderNumber }, select: { id: true, status: true, trackingNumber: true } });
      if (!order) {
        row.message = "No such order.";
        continue;
      }
      if (order.status === "CANCELLED" || order.status === "DELIVERED") {
        row.message = `The order is ${order.status.toLowerCase()}.`;
        continue;
      }
      if (order.status === "SHIPPED" && order.trackingNumber === tracking) {
        row.ok = true;
        row.message = "Already shipped with this number.";
        continue;
      }
      if (dryRun) {
        row.ok = true;
        row.message = order.status === "SHIPPED" ? "Tracking number will be changed" : "Will be marked shipped";
        continue;
      }
      try {
        await changeOrderStatus({
          orderId: order.id,
          status: "SHIPPED",
          courierName,
          trackingNumber: tracking,
          actor: user.email,
          activityActor: actorOf(user),
        });
        row.ok = true;
        row.message = order.status === "SHIPPED" ? "Tracking updated, customer told" : "Shipped, customer told";
      } catch (error) {
        row.message = error instanceof OrderChangeError ? error.message : "Could not update this order.";
        if (!(error instanceof OrderChangeError)) console.error("bulk ship line failed:", error);
      }
    }
    return NextResponse.json({ courierName, dryRun: Boolean(dryRun), rows });
  } catch (error) {
    console.error("bulk ship failed:", error);
    return jsonError("Could not add the tracking numbers.", 500);
  }
}
