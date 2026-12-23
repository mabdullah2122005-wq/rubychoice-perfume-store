import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { orderWhatsAppSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { requestOrderConfirmation, sendShippedUpdate, whatsappConfigured } from "@/lib/whatsapp";

// Admin order page → WhatsApp panel: send the confirmation request or the
// tracking message (again) through the WhatsApp Cloud API.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("orders");
    if (!user) return jsonError("You don't have access to this.", 403);
    if (!whatsappConfigured()) return jsonError("WhatsApp messages aren't set up yet (see docs/WHATSAPP_SETUP.md).", 503);

    const parsed = orderWhatsAppSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const { id } = await params;
    const order = await db.order.findUnique({ where: { id }, select: { status: true, paymentMethod: true, trackingNumber: true } });
    if (!order) return jsonError("Order not found.", 404);

    if (parsed.data.action === "confirm-request") {
      if (order.status !== "PENDING" || order.paymentMethod !== "COD") {
        return jsonError("Only Cash on Delivery orders that are still pending can be asked to confirm.", 409);
      }
      const ok = await requestOrderConfirmation(id);
      return ok ? NextResponse.json({ ok }) : jsonError("WhatsApp didn't accept the message. The reason is in the WhatsApp panel.", 502);
    }
    if (order.status !== "SHIPPED" || !order.trackingNumber) {
      return jsonError("Mark the order shipped with a tracking number first.", 409);
    }
    const ok = await sendShippedUpdate(id);
    return ok ? NextResponse.json({ ok }) : jsonError("WhatsApp didn't accept the message. The reason is in the WhatsApp panel.", 502);
  } catch (error) {
    console.error("order whatsapp failed:", error);
    return jsonError("Could not send the WhatsApp message.", 500);
  }
}
