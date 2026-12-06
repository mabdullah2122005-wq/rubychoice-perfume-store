import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { orderTagsSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";

// Replace an order's tags ("vip", "gift", "exchange"…). Used for filtering
// the orders list; logged on the timeline.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("orders");
    if (!user) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const parsed = orderTagsSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const tags = [...new Set(parsed.data.tags.map((t) => t.replace(/\s+/g, " ")))];

    const exists = await db.order.findUnique({ where: { id }, select: { id: true } });
    if (!exists) return jsonError("Order not found.", 404);

    await db.order.update({
      where: { id },
      data: {
        tags,
        events: { create: { kind: "TAGS", message: tags.length ? `Tags set to: ${tags.join(", ")}` : "Tags removed", actor: user.email } },
      },
    });
    return NextResponse.json({ tags });
  } catch (error) {
    console.error("order tags failed:", error);
    return jsonError("Could not save the tags.", 500);
  }
}
