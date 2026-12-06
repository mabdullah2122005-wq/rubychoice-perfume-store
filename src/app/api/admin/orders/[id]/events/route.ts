import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { orderCommentSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";

// Internal comment on an order's timeline ("Called, will collect Friday").
// Staff-only; customers never see these.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("orders");
    if (!user) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const parsed = orderCommentSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const exists = await db.order.findUnique({ where: { id }, select: { id: true } });
    if (!exists) return jsonError("Order not found.", 404);

    const event = await db.orderEvent.create({
      data: { orderId: id, kind: "NOTE", message: parsed.data.message, actor: user.email },
    });
    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    console.error("order comment failed:", error);
    return jsonError("Could not save the comment.", 500);
  }
}
