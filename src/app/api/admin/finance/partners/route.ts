import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { partnersSaveSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { actorOf, recordActivity } from "@/lib/activity";
import { dayToDate, formatShare, monthKeyOf } from "@/lib/finance-shared";

// Owner only: save every partner at once (names, emails, shares). Active
// shares must total exactly 100% — checked in partnersSaveSchema.
export async function PUT(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("owner");
    if (!user) return jsonError("Only the store owner can change partners and shares.", 403);

    const parsed = partnersSaveSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const rows = parsed.data.partners;

    const existing = await db.partner.findMany();
    const sentIds = new Set(rows.map((r) => r.id).filter(Boolean));
    if (existing.some((p) => !sentIds.has(p.id))) {
      return jsonError("Someone else changed the partners. Reload the page and try again.", 409);
    }
    if (rows.some((r) => r.id && !existing.find((p) => p.id === r.id))) {
      return jsonError("A partner was removed meanwhile. Reload the page and try again.", 409);
    }

    await db.$transaction(
      rows.map((r) => {
        const data = {
          name: r.name,
          email: r.email,
          phone: r.phone,
          shareBps: r.shareBps,
          active: r.active,
          joinedAt: dayToDate(r.joinedOn),
        };
        return r.id ? db.partner.update({ where: { id: r.id }, data }) : db.partner.create({ data });
      })
    );
    // Monthly reports are emailed from the month partners were first set up.
    await db.financeSettings.upsert({
      where: { id: "main" },
      update: {},
      create: { id: "main", reportsFrom: monthKeyOf(new Date()) },
    });
    await db.financeSettings.updateMany({ where: { id: "main", reportsFrom: "" }, data: { reportsFrom: monthKeyOf(new Date()) } });

    const summary = rows.filter((r) => r.active).map((r) => `${r.name} ${formatShare(r.shareBps)}`).join(", ");
    const changed = rows
      .map((r) => {
        const old = existing.find((p) => p.id === r.id);
        if (!old) return `Added ${r.name} (${formatShare(r.shareBps)})`;
        const bits = [
          old.shareBps !== r.shareBps && `share ${formatShare(old.shareBps)} → ${formatShare(r.shareBps)}`,
          old.active !== r.active && (r.active ? "made active" : "made inactive"),
          old.name !== r.name && `renamed from ${old.name}`,
          old.email !== r.email && "email changed",
        ].filter(Boolean);
        return bits.length ? `${r.name}: ${bits.join(", ")}` : null;
      })
      .filter(Boolean);
    if (changed.length) {
      after(() =>
        recordActivity({
          area: "finance",
          kind: "PARTNERS",
          notify: "money",
          title: `Partners updated: ${summary}`,
          body: changed.join("\n"),
          href: "/admin/finance/partners",
          actor: actorOf(user),
        })
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("partners save failed:", error);
    return jsonError("Could not save the partners.", 500);
  }
}
