import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { financeEntrySchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { actorOf, recordActivity } from "@/lib/activity";
import { formatPrice } from "@/lib/format";
import { dayKeyOf, dayToDate } from "@/lib/finance-shared";
import { checkFinanceRefs } from "@/lib/finance";

type Ctx = { params: Promise<{ id: string }> };

// Edit an expense / income. Every edit is announced to the partners with the
// old amount, so nothing changes silently.
export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("finance");
    if (!user) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const before = await db.financeEntry.findUnique({ where: { id } });
    if (!before) return jsonError("Not found.", 404);
    const parsed = financeEntrySchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const e = parsed.data;
    const problem = await checkFinanceRefs(e.paidByPartnerId, e.fileId);
    if (problem) return jsonError(problem, 400);

    await db.financeEntry.update({
      where: { id },
      data: {
        type: e.type,
        date: dayToDate(e.date),
        category: e.category,
        description: e.description,
        amountCents: e.amountCents,
        method: e.method,
        vendor: e.vendor,
        paidByPartnerId: e.paidByPartnerId,
        recurring: e.recurring,
        fileId: e.fileId,
      },
    });
    if (before.fileId && before.fileId !== e.fileId) await removeFileIfUnused(before.fileId);

    const what = e.type === "EXPENSE" ? "Expense" : "Income";
    const changes = [
      before.amountCents !== e.amountCents && `Amount ${formatPrice(before.amountCents)} → ${formatPrice(e.amountCents)}`,
      before.description !== e.description && `Was “${before.description}”`,
      dayKeyOf(before.date) !== e.date && `Date ${dayKeyOf(before.date)} → ${e.date}`,
      before.category !== e.category && "Category changed",
      before.paidByPartnerId !== e.paidByPartnerId && "Who paid changed",
    ].filter(Boolean);
    after(() =>
      recordActivity({
        area: "finance",
        kind: `${e.type}_EDIT`,
        notify: "money",
        title: `${what} edited: ${formatPrice(e.amountCents)} · ${e.description}`,
        body: changes.join("\n") || "Details updated",
        href: `/admin/finance/expenses?month=${e.date.slice(0, 7)}`,
        actor: actorOf(user),
      })
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("finance entry update failed:", error);
    return jsonError("Could not save the change.", 500);
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("finance");
    if (!user) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const entry = await db.financeEntry.findUnique({ where: { id } });
    if (!entry) return jsonError("Not found.", 404);
    await db.financeEntry.delete({ where: { id } });
    if (entry.fileId) await removeFileIfUnused(entry.fileId);

    after(() =>
      recordActivity({
        area: "finance",
        kind: `${entry.type}_DELETE`,
        notify: "money",
        title: `${entry.type === "EXPENSE" ? "Expense" : "Income"} deleted: ${formatPrice(entry.amountCents)} · ${entry.description}`,
        body: `It was dated ${dayKeyOf(entry.date)}${entry.recurring ? " and repeated monthly (future months won't be added)" : ""}.`,
        href: `/admin/finance/expenses?month=${dayKeyOf(entry.date).slice(0, 7)}`,
        actor: actorOf(user),
      })
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("finance entry delete failed:", error);
    return jsonError("Could not delete it.", 500);
  }
}

async function removeFileIfUnused(fileId: string) {
  const [entries, docs] = await Promise.all([
    db.financeEntry.count({ where: { fileId } }),
    db.businessDocument.count({ where: { fileId } }),
  ]);
  if (entries + docs === 0) await db.storedFile.deleteMany({ where: { id: fileId } });
}
