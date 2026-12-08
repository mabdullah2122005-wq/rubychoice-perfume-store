import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { partnerPrefsSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { actorOf, recordActivity } from "@/lib/activity";

type Ctx = { params: Promise<{ id: string }> };

// Email preferences: the owner can set anyone's; a partner can set their own.
export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("finance");
    if (!user) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const partner = await db.partner.findUnique({ where: { id }, select: { email: true } });
    if (!partner) return jsonError("Partner not found.", 404);
    if (!user.isOwner && partner.email !== user.email.toLowerCase()) {
      return jsonError("You can only change your own email settings.", 403);
    }
    const parsed = partnerPrefsSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    await db.partner.update({ where: { id }, data: parsed.data });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("partner prefs failed:", error);
    return jsonError("Could not save.", 500);
  }
}

// Owner only. Partners with money records can't be deleted (history must
// stay complete) — make them inactive instead.
export async function DELETE(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("owner");
    if (!user) return jsonError("Only the store owner can remove partners.", 403);

    const { id } = await params;
    const partner = await db.partner.findUnique({
      where: { id },
      include: { _count: { select: { capital: true, paidEntries: true } } },
    });
    if (!partner) return jsonError("Partner not found.", 404);
    if (partner.active) return jsonError("Make the partner inactive (and re-split the shares) first.", 409);
    if (partner._count.capital + partner._count.paidEntries > 0) {
      return jsonError("This partner has money records, so they stay in the books. Keep them inactive instead.", 409);
    }
    const reports = await db.financeReport.findMany({ where: { sentAt: { not: null } }, select: { data: true } });
    const inReport = reports.some((r) =>
      ((r.data as { partners?: { id: string }[] } | null)?.partners ?? []).some((p) => p.id === id)
    );
    if (inReport) {
      return jsonError("This partner had a profit share in a sent monthly report, so they stay in the books. Keep them inactive instead.", 409);
    }
    await db.partner.delete({ where: { id } });
    after(() =>
      recordActivity({
        area: "finance",
        kind: "PARTNERS",
        notify: "money",
        title: `Partner removed: ${partner.name}`,
        href: "/admin/finance/partners",
        actor: actorOf(user),
      })
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("partner delete failed:", error);
    return jsonError("Could not remove the partner.", 500);
  }
}
