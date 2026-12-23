import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { orderResponseSchema } from "@/lib/validation";
import { csrfGuard, getClientIp, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { readOrderToken, tokenMatches } from "@/lib/order-link";
import { changeOrderStatus, OrderChangeError } from "@/lib/order-status";

// The customer's own "Confirm order" / "Cancel order" buttons on their private
// order page (/order/<token>, linked from every order email). The signed token
// is the proof that it's their order.
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    if (!rateLimit(`order-respond:${getClientIp(request)}`, 20, 10 * 60 * 1000)) {
      return jsonError("Too many attempts. Please try again in a few minutes.", 429);
    }
    const parsed = orderResponseSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const read = readOrderToken(parsed.data.token);
    const order = read ? await db.order.findUnique({ where: { orderNumber: read.orderNumber }, select: { id: true, status: true, paymentMethod: true } }) : null;
    if (!read || !order || !tokenMatches(order.id, read.sig)) return jsonError("This link doesn't match an order.", 404);

    if (parsed.data.action === "confirm") {
      if (order.paymentMethod !== "COD") return jsonError("This order doesn't need confirming.", 409);
      await changeOrderStatus({ orderId: order.id, status: "CONFIRMED", actor: "customer", via: "on the order page", onlyFrom: ["PENDING"] });
    } else {
      await changeOrderStatus({ orderId: order.id, status: "CANCELLED", actor: "customer", via: "on the order page", onlyFrom: ["PENDING", "CONFIRMED"] });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof OrderChangeError) return jsonError(error.message, error.httpStatus);
    console.error("order respond failed:", error);
    return jsonError("Could not update your order. Please WhatsApp us.", 500);
  }
}
