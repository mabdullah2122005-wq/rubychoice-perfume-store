import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { financeSettingsSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { actorOf, recordActivity } from "@/lib/activity";
import { formatPrice } from "@/lib/format";
import { getFinanceSettings } from "@/lib/finance";

// Owner only: profit method, opening cash, monthly budgets.
export async function PATCH(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("owner");
    if (!user) return jsonError("Only the store owner can change finance settings.", 403);

    const parsed = financeSettingsSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const s = parsed.data;
    const before = await getFinanceSettings();
    const budgets = Object.fromEntries(Object.entries(s.budgets).filter(([, v]) => (v ?? 0) > 0));
    await db.financeSettings.upsert({
      where: { id: "main" },
      update: { profitMethod: s.profitMethod, openingCashCents: s.openingCashCents, budgets },
      create: { id: "main", profitMethod: s.profitMethod, openingCashCents: s.openingCashCents, budgets },
    });

    const changes = [
      before.profitMethod !== s.profitMethod &&
        `Profit is now worked out as ${s.profitMethod === "COGS" ? "sales − cost of items sold − running expenses" : "money in − money out"}`,
      before.openingCashCents !== s.openingCashCents &&
        `Opening cash ${formatPrice(before.openingCashCents)} → ${formatPrice(s.openingCashCents)}`,
      JSON.stringify(before.budgets) !== JSON.stringify(budgets) && "Monthly budgets updated",
    ].filter(Boolean);
    if (changes.length) {
      after(() =>
        recordActivity({
          area: "finance",
          kind: "FINANCE_SETTINGS",
          notify: "money",
          // Changing how profit is calculated changes everyone's numbers: say so loudly.
          quiet: before.profitMethod === s.profitMethod && before.openingCashCents === s.openingCashCents,
          title: "Finance settings changed",
          body: changes.join("\n"),
          href: "/admin/finance/settings",
          actor: actorOf(user),
        })
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("finance settings failed:", error);
    return jsonError("Could not save the settings.", 500);
  }
}
