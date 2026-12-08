import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import { requireArea } from "@/lib/staff";
import { buildMonthlyReport, reportCostsCents, type MonthlyReportData } from "@/lib/finance-report";
import { formatShare, isMonthKey, monthKeyOf, monthLabel } from "@/lib/finance-shared";
import { PageHeader, Panel, Empty, Pill } from "@/components/admin/ui";
import PrintButton from "@/components/admin/PrintButton";
import SendReportButton from "@/components/admin/finance/SendReportButton";

export async function generateMetadata({ params }: { params: Promise<{ month: string }> }) {
  const { month } = await params;
  return { title: isMonthKey(month) ? `${monthLabel(month)} report` : "Report" };
}

const fullDay = (d: Date) => new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" }).format(d);
const pkDay = (iso: string) => new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export default async function ReportPage({ params }: { params: Promise<{ month: string }> }) {
  await requireArea("finance");
  const { month } = await params;
  const current = monthKeyOf(new Date());
  if (!isMonthKey(month) || month > current) notFound();

  const saved = await db.financeReport.findUnique({ where: { month } });
  const fromSnapshot = Boolean(saved?.sentAt && saved.data);
  const r: MonthlyReportData = fromSnapshot ? (saved!.data as unknown as MonthlyReportData) : await buildMonthlyReport(month);
  const s = r.summary;
  const o = s.orders;
  const finished = month < current;
  const sentTo = Array.isArray(saved?.sentTo) ? (saved!.sentTo as string[]) : [];

  const pl: [string, number, boolean?][] = [
    ["Website sales (after discounts)", o.revenueCents],
    ...(s.otherIncomeCents ? ([["Other income", s.otherIncomeCents]] as [string, number][]) : []),
    ...(r.method === "COGS"
      ? ([
          ["Cost of items sold", -s.cogs.cents],
          ["Running expenses", -s.expenses.runningCents],
        ] as [string, number][])
      : ([["Expenses", -s.expenses.totalCents]] as [string, number][])),
    ["Net profit", s.netProfitCents, true],
  ];

  return (
    <div className="space-y-6 print:space-y-4">
      <div className="print:hidden">
        <PageHeader
          back={{ href: "/admin/finance/reports", label: "Reports" }}
          title={`${r.label} report`}
          subtitle={
            fromSnapshot
              ? `The copy emailed on ${fullDay(saved!.sentAt!)}${sentTo.length ? ` to ${sentTo.length} partner${sentTo.length === 1 ? "" : "s"}` : ""}.`
              : finished
                ? "Live numbers. Not emailed yet."
                : "This month so far (live). The final report is emailed on the 1st."
          }
          actions={
            <>
              {finished && <SendReportButton month={month} label={r.label} sent={fromSnapshot} />}
              <a href={`/api/admin/finance/export?month=${month}`} className="btn-outline !px-4 !py-2 !text-[10px]">
                Spreadsheet ↓
              </a>
              <PrintButton label="Print / save PDF" />
            </>
          }
        />
      </div>

      {/* Print header */}
      <div className="hidden print:block">
        <p className="font-serif text-2xl tracking-[0.16em]">{site.name.toUpperCase()}</p>
        <p className="text-sm">Monthly report · {r.label}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 print:grid-cols-2">
        <Panel title="Profit & loss">
          <ul className="divide-y divide-parchment/70 text-sm">
            {pl.map(([label, cents, strong]) => (
              <li key={label} className={`flex justify-between gap-4 py-2 ${strong ? "text-base font-medium" : ""}`}>
                <span>{label}</span>
                <span className={`tabular-nums ${strong && cents < 0 ? "text-wine" : ""}`}>
                  {!strong && cents < 0 ? "− " : ""}
                  {formatPrice(Math.abs(cents))}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] text-ink-soft">
            {r.method === "COGS" ? "Accurate method: sales − cost of items sold − running expenses." : "Simple method: money in − money out."}{" "}
            Previous month ({monthLabel(r.previous.month, true)}): net profit {formatPrice(r.previous.netProfitCents)}.
          </p>
        </Panel>

        <Panel title="Sales & cash">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {(
              [
                ["Orders", String(o.count)],
                ["Items sold", String(o.itemsSold)],
                ["Average order", formatPrice(o.aovCents)],
                ["Discounts given", formatPrice(o.discountCents)],
                ["Delivery charged", formatPrice(o.shippingCents)],
                ["Cancelled", `${o.cancelled.count} (${formatPrice(o.cancelled.cents)})`],
                ["Money received", formatPrice(o.collectedCents)],
                ["COD with courier", formatPrice(o.codWithCourierCents)],
                ["Ad spend", formatPrice(s.adSpendCents)],
                ["Sales per Rs 1 of ads", s.roas ? `Rs ${s.roas.toFixed(1)}` : "—"],
              ] as [string, string][]
            ).map(([k, v]) => (
              <div key={k}>
                <dt className="text-[11px] uppercase tracking-[0.12em] text-ink-soft">{k}</dt>
                <dd className="mt-0.5 tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <Panel title="Each partner" bodyClassName="">
        {r.partners.length === 0 ? (
          <Empty>No partners were set up.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-parchment text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                  <th className="px-5 py-2.5 font-medium">Partner</th>
                  <th className="px-3 py-2.5 font-medium">Share</th>
                  <th className="px-3 py-2.5 text-right font-medium">Profit share</th>
                  <th className="px-3 py-2.5 text-right font-medium">Put in</th>
                  <th className="px-3 py-2.5 text-right font-medium">Took out</th>
                  <th className="px-5 py-2.5 text-right font-medium">Balance at month end</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-parchment/70">
                {r.partners.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 font-medium">{p.name}</td>
                    <td className="px-3 py-3">{formatShare(p.shareBps)}</td>
                    <td className={`px-3 py-3 text-right tabular-nums ${p.netProfitCents < 0 ? "text-wine" : ""}`}>{formatPrice(p.netProfitCents)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{formatPrice(p.contributedCents)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{formatPrice(p.withdrawnCents)}</td>
                    <td className="px-5 py-3 text-right font-medium tabular-nums">{formatPrice(p.balanceCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-parchment px-5 py-3 text-[11px] text-ink-soft">
          Money in {formatPrice(o.revenueCents + s.otherIncomeCents)} − costs {formatPrice(reportCostsCents(r))} = profit {formatPrice(s.netProfitCents)}, split by share.
        </p>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2 print:grid-cols-2">
        <Panel title="Where the money went">
          {s.expenses.byCategory.length === 0 ? (
            <Empty>No expenses this month.</Empty>
          ) : (
            <ul className="divide-y divide-parchment/70 text-sm">
              {s.expenses.byCategory.map((c) => (
                <li key={c.key} className="flex justify-between gap-4 py-2">
                  <span>{c.label}</span>
                  <span className="tabular-nums">
                    {formatPrice(c.cents)}
                    <span className="ml-2 text-xs text-ink-soft">{s.expenses.totalCents ? Math.round((c.cents / s.expenses.totalCents) * 100) : 0}%</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Best sellers">
          {s.topProducts.length === 0 ? (
            <Empty>No sales this month.</Empty>
          ) : (
            <ul className="divide-y divide-parchment/70 text-sm">
              {s.topProducts.map((p) => (
                <li key={p.name} className="flex justify-between gap-4 py-2">
                  <span className="min-w-0 truncate">
                    {p.name} <span className="text-xs text-ink-soft">×{p.quantity}</span>
                  </span>
                  <span className="tabular-nums">{formatPrice(p.revenueCents)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title={`All records (${r.entries.length})`} bodyClassName="">
        {r.entries.length === 0 ? (
          <Empty>No expenses or other income recorded.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-parchment text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                  <th className="px-5 py-2.5 font-medium">Date</th>
                  <th className="px-3 py-2.5 font-medium">What</th>
                  <th className="px-3 py-2.5 font-medium">Category</th>
                  <th className="px-3 py-2.5 font-medium">Paid by</th>
                  <th className="px-5 py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-parchment/70">
                {r.entries.map((e, i) => (
                  <tr key={i}>
                    <td className="whitespace-nowrap px-5 py-2.5 text-xs text-ink-soft">{pkDay(e.date)}</td>
                    <td className="px-3 py-2.5">
                      {e.description}
                      {e.vendor && <span className="block text-xs text-ink-soft">{e.vendor}</span>}
                    </td>
                    <td className="px-3 py-2.5 text-xs">{e.category}</td>
                    <td className="px-3 py-2.5 text-xs">
                      {e.paidBy === "Business" ? e.method : <Pill tone="warn">{e.paidBy}</Pill>}
                    </td>
                    <td className={`px-5 py-2.5 text-right tabular-nums ${e.type === "INCOME" ? "text-emerald-800" : ""}`}>
                      {e.type === "INCOME" ? "+" : "−"} {formatPrice(e.amountCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {r.capital.length > 0 && (
        <Panel title="Partner money in / out" bodyClassName="">
          <ul className="divide-y divide-parchment/70 text-sm">
            {r.capital.map((c, i) => (
              <li key={i} className="flex items-center gap-4 px-5 py-2.5">
                <span className="w-16 shrink-0 text-xs text-ink-soft">{pkDay(c.date)}</span>
                <span className="flex-1">
                  {c.partner}: {c.kind.toLowerCase()}
                  {c.note && <span className="block text-xs text-ink-soft">{c.note}</span>}
                </span>
                <span className="tabular-nums">{formatPrice(c.amountCents)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <p className="px-1 text-[11px] text-ink-soft">
        Made {fullDay(new Date(r.generatedAt))}. Profit share is not money paid out: payouts are recorded as &ldquo;took money out&rdquo;.
      </p>
    </div>
  );
}
