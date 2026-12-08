// Jobs run by /api/cron/daily (Vercel Cron, 08:00 Pakistan time). Every job
// is safe to run more than once: each checks what was already done.
import { db } from "./db";
import { formatPrice } from "./format";
import { recordActivity } from "./activity";
import { sendMonthlyReport } from "./finance-report";
import { getFinanceSettings } from "./finance";
import { categoryLabel, dayKeyOf, dayToDate, monthKeyOf, monthRange, shiftMonth } from "./finance-shared";

/**
 * Monthly expenses (rent, salaries, software…) marked "repeat every month":
 * copies each one into the current month on the same day (clamped to the
 * month's length), once. Copies point back with recurringFromId.
 */
export async function createRecurringEntries(now = new Date()): Promise<number> {
  const month = monthKeyOf(now);
  const { start, end } = monthRange(month);
  const templates = await db.financeEntry.findMany({
    where: { recurring: true, date: { lt: start } },
    orderBy: { date: "asc" },
  });
  if (templates.length === 0) return 0;
  const done = await db.financeEntry.findMany({
    where: { recurringFromId: { in: templates.map((t) => t.id) }, date: { gte: start, lt: end } },
    select: { recurringFromId: true },
  });
  const doneIds = new Set(done.map((d) => d.recurringFromId));
  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const today = dayKeyOf(now);

  const created: { description: string; category: string; amountCents: number }[] = [];
  for (const t of templates) {
    if (doneIds.has(t.id)) continue;
    const day = Math.min(Number(dayKeyOf(t.date).slice(8, 10)), daysInMonth);
    const dayKey = `${month}-${String(day).padStart(2, "0")}`;
    if (dayKey > today) continue; // not due yet this month
    await db.financeEntry.create({
      data: {
        type: t.type,
        date: dayToDate(dayKey),
        category: t.category,
        description: t.description,
        amountCents: t.amountCents,
        method: t.method,
        vendor: t.vendor,
        paidByPartnerId: null, // who pays this month isn't known; edit it if a partner paid
        recurring: false,
        recurringFromId: t.id,
        createdBy: "Automatic (monthly)",
      },
    });
    created.push({ description: t.description, category: t.category, amountCents: t.amountCents });
  }
  if (created.length) {
    await recordActivity({
      area: "finance",
      kind: "RECURRING",
      notify: "money",
      quiet: true,
      title: `${created.length} monthly expense${created.length === 1 ? "" : "s"} added automatically`,
      body: created
        .map((c) => `${c.description || categoryLabel("EXPENSE", c.category)}: ${formatPrice(c.amountCents)}`)
        .join("\n"),
      href: `/admin/finance/expenses?month=${month}`,
    });
  }
  return created.length;
}

/**
 * On or after the 1st: emails last month's report, once. Only from the first
 * month partners were set up (no surprise reports for months before that).
 */
export async function maybeSendLastMonthReport(now = new Date()): Promise<{ sent: boolean; month: string; reason?: string }> {
  const month = shiftMonth(monthKeyOf(now), -1);
  const settings = await getFinanceSettings();
  if (!settings.reportsFrom) return { sent: false, month, reason: "partners not set up yet" };
  if (month < settings.reportsFrom) return { sent: false, month, reason: "before partners were set up" };
  const result = await sendMonthlyReport(month, { actor: "Automatic (monthly)" });
  return { sent: result.sent, month, reason: result.reason };
}
