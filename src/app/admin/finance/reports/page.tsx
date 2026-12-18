import Link from "@/components/admin/AdminLink";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { requireArea } from "@/lib/staff";
import { firstActivityMonth, getFinanceSettings, monthlySeries } from "@/lib/finance";
import { monthKeyOf, monthLabel, monthsBetween, shiftMonth } from "@/lib/finance-shared";
import { PageHeader, Panel, Stat, Empty, Pill } from "@/components/admin/ui";

export const metadata = { title: "Reports" };

const fullDay = (d: Date) => new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }).format(d);

export default async function ReportsPage() {
  await requireArea("finance");
  const current = monthKeyOf(new Date());
  const [settings, first, sent] = await Promise.all([
    getFinanceSettings(),
    firstActivityMonth(),
    db.financeReport.findMany({ select: { month: true, sentAt: true, sentTo: true } }),
  ]);
  // Up to 24 months back, never before the first record.
  const from = first && first > shiftMonth(current, -23) ? first : shiftMonth(current, -23);
  const keys = first ? monthsBetween(from, current) : [current];
  const series = await monthlySeries(keys, settings.profitMethod);
  const sentBy = new Map(sent.map((r) => [r.month, r]));

  const year = current.slice(0, 4);
  const ytd = series.filter((m) => m.key.startsWith(year));
  const sum = (f: (m: (typeof series)[number]) => number) => ytd.reduce((s, m) => s + f(m), 0);
  const ytdSales = sum((m) => m.summary.orders.revenueCents + m.summary.otherIncomeCents);
  const ytdExpenses = sum((m) => m.summary.expenses.totalCents);
  const ytdProfit = sum((m) => m.summary.netProfitCents);
  const ytdOrders = sum((m) => m.summary.orders.count);

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/admin/finance", label: "Finance" }}
        title="Reports"
        subtitle="A report for every month. On the 1st of each month, last month's report is emailed to every partner automatically."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={`Money in · ${year}`} value={formatPrice(ytdSales)} hint="Sales + other income" />
        <Stat label={`Expenses · ${year}`} value={formatPrice(ytdExpenses)} />
        <Stat label={`Net profit · ${year}`} value={formatPrice(ytdProfit)} tone={ytdProfit < 0 ? "alert" : undefined} hint={ytdSales > 0 ? `${Math.round((ytdProfit / ytdSales) * 100)}% margin` : undefined} />
        <Stat label={`Orders · ${year}`} value={String(ytdOrders)} />
      </div>

      <Panel title="Monthly reports" bodyClassName="">
        {series.length === 0 ? (
          <Empty>No records yet.</Empty>
        ) : (
          <ul className="divide-y divide-parchment/70">
            {[...series].reverse().map(({ key, summary: s }) => {
              const r = sentBy.get(key);
              const to = Array.isArray(r?.sentTo) ? (r!.sentTo as string[]).length : 0;
              const inProgress = key === current;
              return (
                <li key={key}>
                  <Link href={`/admin/finance/reports/${key}`} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 hover:bg-cream-dark/40">
                    <span className="w-36 font-serif text-lg">{monthLabel(key)}</span>
                    <span className="flex flex-1 flex-wrap gap-x-6 gap-y-1 text-sm">
                      <span>
                        <span className="text-xs text-ink-soft">Sales </span>
                        <span className="tabular-nums">{formatPrice(s.orders.revenueCents + s.otherIncomeCents)}</span>
                      </span>
                      <span>
                        <span className="text-xs text-ink-soft">Expenses </span>
                        <span className="tabular-nums">{formatPrice(s.expenses.totalCents)}</span>
                      </span>
                      <span>
                        <span className="text-xs text-ink-soft">Profit </span>
                        <span className={`font-medium tabular-nums ${s.netProfitCents < 0 ? "text-wine" : ""}`}>{formatPrice(s.netProfitCents)}</span>
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      {inProgress ? (
                        <Pill>In progress</Pill>
                      ) : r?.sentAt ? (
                        <Pill tone="good">
                          Emailed {fullDay(r.sentAt)}
                          {to ? ` · ${to}` : ""}
                        </Pill>
                      ) : settings.reportsFrom && key >= settings.reportsFrom ? (
                        <Pill tone="warn">Not emailed yet</Pill>
                      ) : (
                        <Pill>Before partners set up</Pill>
                      )}
                      <span className="text-xs text-gold">Open →</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <p className="px-1 text-[11px] leading-relaxed text-ink-soft">
        Each report shows the month&apos;s sales, expenses, profit, every partner&apos;s share and balance, and every record. Open one to print it,
        save it as PDF, or download it as a spreadsheet for your accountant.
      </p>
    </div>
  );
}
