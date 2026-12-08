import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { csrfGuard, jsonError } from "@/lib/http";
import { actorOf, recordActivity } from "@/lib/activity";
import { formatPrice } from "@/lib/format";
import { dayKeyOf } from "@/lib/finance-shared";

// Remove a mistaken deposit / withdrawal (announced to the partners).
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("finance");
    if (!user) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const row = await db.partnerTransaction.findUnique({ where: { id }, include: { partner: { select: { name: true } } } });
    if (!row) return jsonError("Not found.", 404);
    await db.partnerTransaction.delete({ where: { id } });
    after(() =>
      recordActivity({
        area: "finance",
        kind: `${row.kind}_DELETE`,
        notify: "money",
        title: `Deleted: ${row.partner.name} ${row.kind === "CONTRIBUTION" ? "put in" : "took out"} ${formatPrice(row.amountCents)}`,
        body: `It was dated ${dayKeyOf(row.date)}.${row.note ? `\n${row.note}` : ""}`,
        href: `/admin/finance/partners?partner=${row.partnerId}`,
        actor: actorOf(user),
      })
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("capital delete failed:", error);
    return jsonError("Could not delete it.", 500);
  }
}
