import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { financeEntrySchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { actorOf, recordActivity } from "@/lib/activity";
import { formatPrice } from "@/lib/format";
import { categoryLabel, dayToDate } from "@/lib/finance-shared";
import { checkFinanceRefs } from "@/lib/finance";

// Record an expense or a non-website income.
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("finance");
    if (!user) return jsonError("You don't have access to this.", 403);

    const parsed = financeEntrySchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const e = parsed.data;
    const problem = await checkFinanceRefs(e.paidByPartnerId, e.fileId);
    if (problem) return jsonError(problem, 400);

    const entry = await db.financeEntry.create({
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
        createdBy: actorOf(user),
      },
      include: { paidByPartner: { select: { name: true } } },
    });

    after(() =>
      recordActivity({
        area: "finance",
        kind: e.type,
        notify: "money",
        title: `${e.type === "EXPENSE" ? "Expense" : "Income"}: ${formatPrice(e.amountCents)} · ${e.description}`,
        body: [
          categoryLabel(e.type, e.category),
          e.vendor && `${e.type === "EXPENSE" ? "Paid to" : "From"} ${e.vendor}`,
          entry.paidByPartner && `Paid by ${entry.paidByPartner.name} from their own pocket`,
          e.recurring && "Repeats every month",
          `Dated ${e.date}`,
        ]
          .filter(Boolean)
          .join("\n"),
        href: `/admin/finance/expenses?month=${e.date.slice(0, 7)}`,
        actor: actorOf(user),
      })
    );
    return NextResponse.json({ entry: { id: entry.id } }, { status: 201 });
  } catch (error) {
    console.error("finance entry create failed:", error);
    return jsonError("Could not save it.", 500);
  }
}
