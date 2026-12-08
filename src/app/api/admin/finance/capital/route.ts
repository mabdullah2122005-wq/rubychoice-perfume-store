import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { capitalSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { actorOf, recordActivity } from "@/lib/activity";
import { formatPrice } from "@/lib/format";
import { dayToDate, PAYMENT_METHODS } from "@/lib/finance-shared";

// A partner puts money into the business or takes money out.
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("finance");
    if (!user) return jsonError("You don't have access to this.", 403);

    const parsed = capitalSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const c = parsed.data;
    const partner = await db.partner.findUnique({ where: { id: c.partnerId }, select: { name: true } });
    if (!partner) return jsonError("That partner doesn't exist.", 400);

    const row = await db.partnerTransaction.create({
      data: {
        partnerId: c.partnerId,
        kind: c.kind,
        amountCents: c.amountCents,
        date: dayToDate(c.date),
        method: c.method,
        note: c.note,
        createdBy: actorOf(user),
      },
    });
    after(() =>
      recordActivity({
        area: "finance",
        kind: c.kind,
        notify: "money",
        title:
          c.kind === "CONTRIBUTION"
            ? `${partner.name} put ${formatPrice(c.amountCents)} into the business`
            : `${partner.name} took ${formatPrice(c.amountCents)} out of the business`,
        body: [`${PAYMENT_METHODS[c.method]} · ${c.date}`, c.note].filter(Boolean).join("\n"),
        href: `/admin/finance/partners?partner=${c.partnerId}`,
        actor: actorOf(user),
      })
    );
    return NextResponse.json({ id: row.id }, { status: 201 });
  } catch (error) {
    console.error("capital create failed:", error);
    return jsonError("Could not save it.", 500);
  }
}
