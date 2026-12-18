import Link from "@/components/admin/AdminLink";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { param, type SearchParams } from "@/lib/admin-data";
import { requireArea } from "@/lib/staff";
import {
  cashOnHand,
  firstActivityMonth,
  getFinanceSettings,
  getPartners,
  monthlySeries,
  partnerBalances,
  periodSummary,
} from "@/lib/finance";
import { formatShare, isMonthKey, monthKeyOf, monthLabel, monthRange, monthsBetween, shiftMonth } from "@/lib/finance-shared";
import { PageHeader, Panel, Stat, BarList, Empty, Pill } from "@/components/admin/ui";
import MonthNav from "@/components/admin/finance/MonthNav";

export const metadata = { title: "Finance" };

const pctChange = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);

export default async function FinancePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await requireArea("finance");
  const current = monthKeyOf(new Date());
  const raw = param(await searchParams, "month");
  const month = isMonthKey(raw) && raw <= current ? raw : current;
  const { start, end } = monthRange(month);

  const settings = await getFinanceSettings();
  const method = settings.profitMethod;
  const [partners, first, summary, series, report] = await Promise.all([
    getPartners(),
    firstActivityMonth(),
    periodSummary(start, end, method),
    monthlySeries(monthsBetween(shiftMonth(month, -5), month), method),
    db.financeReport.findUnique({ where: { month: shiftMonth(current, -1) }, select: { sentAt: true } }),
  ]);
  const [balances, cash] = await Promise.all([partnerBalances(partners, method), cashOnHand(settings.openingCashCents, method)]);
  const prev = series[series.length - 2]?.summary;
  const monthRow = balances.monthly.find((m) => m.key === month);
  const thisMonthShares = monthRow?.shares ?? {};
  const shareBpsIn = (id: string, fallback: number) => monthRow?.holders.find((h) => h.id === id)?.shareBps ?? (monthRow ? 0 : fallback);
  const shown = balances.balances.filter((b) => b.partner.active || thisMonthShares[b.partner.id]);
  const s = summary;
  const o = s.orders;

  // Things that need someone's attention.
  const checks: { text: string; href?: string; tone: "warn" | "bad" }[] = [];
  if (partners.length === 0) {
    checks.push({ text: "Add your partners and their shares so profit can be split.", href: "/admin/finance/partners", tone: "bad" });
  }
  for (const c of s.expenses.byCategory) {
    const budget = settings.budgets[c.key];
    if (budget && c.cents > budget) {
      checks.push({ text: `${c.label} is over budget: ${formatPrice(c.cents)} of ${formatPrice(budget)}.`, href: `/admin/finance/expenses?month=${month}&category=${c.key}`, tone: "bad" });
    }
  }
  if (method === "COGS" && s.cogs.itemsMissingCost > 0) {
    checks.push({ text: `${s.cogs.itemsMissingCost} sold item${s.cogs.itemsMissingCost === 1 ? " has" : "s have"} no cost price, so profit looks higher than it is.`, href: "/admin/finance/settings#costs", tone: "warn" });
  }
  if (o.pending.count > 0) {
    checks.push({ text: `${o.pending.count} order${o.pending.count === 1 ? " is" : "s are"} still pending (${formatPrice(o.pending.cents)}): not counted as sales until confirmed.`, href: "/admin/orders?status=PENDING", tone: "warn" });
  }
  if (o.codWithCourierCents > 0) {
    checks.push({ text: `${formatPrice(o.codWithCourierCents)} of cash-on-delivery money is with the courier. Mark orders delivered when it's received.`, href: "/admin/orders?status=SHIPPED", tone: "warn" });
  }
  if (partners.length && settings.reportsFrom && shiftMonth(current, -1) >= settings.reportsFrom && !report?.sentAt) {
    checks.push({ text: `The ${monthLabel(shiftMonth(current, -1))} report hasn't been emailed yet.`, href: `/admin/finance/reports/${shiftMonth(current, -1)}`, tone: "warn" });
  }

  const pl: { label: string; cents: number; sign?: "+" | "−"; strong?: boolean; note?: string }[] = [
    { label: "Website sales", cents: o.revenueCents, note: `${o.count} order${o.count === 1 ? "" : "s"}, after discounts, incl. delivery charged` },
    ...(s.otherIncomeCents ? [{ label: "Other income", cents: s.otherIncomeCents, sign: "+" as const }] : []),
    ...(method === "COGS"
      ? [
          { label: "Cost of items sold", cents: s.cogs.cents, sign: "−" as const },
          { label: "Running expenses", cents: s.expenses.runningCents, sign: "−" as const, note: "Everything except stock purchases" },
        ]
      : [{ label: "All expenses", cents: s.expenses.totalCents, sign: "−" as const, note: s.expenses.stockCents ? `Incl. ${formatPrice(s.expenses.stockCents)} stock purchases` : undefined }]),
  ];
  const maxProfit = Math.max(...series.map((m) => Math.abs(m.summary.netProfitCents)), 1);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance"
        subtitle={`Profit, spending and every partner's share. Numbers update live as orders and expenses come in.`}
        actions={
          <>
            <MonthNav month={month} current={current} first={first} href={(m) => (m === current ? "/admin/finance" : `/admin/finance?month=${m}`)} />
            <Link href="/admin/finance/expenses#entry-form" className="btn-dark !px-4 !py-2.5">
              + Add expense
            </Link>
          </>
        }
      />

      {checks.length > 0 && (
        <ul className="space-y-2">
          {checks.map((c, i) => (
            <li key={i} className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${c.tone === "bad" ? "border-wine/30 bg-wine/[0.04]" : "border-amber-300/60 bg-amber-50"}`}>
              <span aria-hidden="true" className={c.tone === "bad" ? "text-wine" : "text-amber-700"}>●</span>
              <span className="flex-1">{c.text}</span>
              {c.href && (
                <Link href={c.href} className="shrink-0 text-xs text-gold hover:underline">
                  Open →
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Headline numbers */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sales" value={formatPrice(o.revenueCents)} change={prev ? pctChange(o.revenueCents, prev.orders.revenueCents) : null} hint="vs last month" />
        <Stat label="Expenses" value={formatPrice(s.expenses.totalCents)} change={prev ? pctChange(s.expenses.totalCents, prev.expenses.totalCents) : null} downIsGood hint="vs last month" href={`/admin/finance/expenses?month=${month}`} />
        <Stat
          label="Net profit"
          value={formatPrice(s.netProfitCents)}
          tone={s.netProfitCents < 0 ? "alert" : undefined}
          hint={s.marginPct === null ? "—" : `${Math.round(s.marginPct)}% of money in`}
        />
        <Stat label="Cash in business" value={formatPrice(cash)} hint="Estimate, all time" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Orders" value={String(o.count)} hint={o.count ? `Avg ${formatPrice(o.aovCents)} · ${o.itemsSold} items` : "No sales yet"} />
        <Stat label="Money received" value={formatPrice(o.collectedCents)} hint={o.uncollectedCents ? `${formatPrice(o.uncollectedCents)} still to collect` : "All collected"} />
        <Stat label="Ad spend" value={formatPrice(s.adSpendCents)} hint={s.roas ? `Rs ${s.roas.toFixed(1)} sales per Rs 1 of ads` : "Add ad costs as expenses"} />
        <Stat label="Cancelled" value={String(o.cancelled.count)} hint={o.cancelled.count ? `${formatPrice(o.cancelled.cents)} lost` : "None"} />
      </div>

      {/* Partner split */}
      <Panel
        title={`Partner split · ${monthLabel(month)}`}
        action={
          <Link href="/admin/finance/partners" className="text-xs text-gold hover:underline">
            Partner accounts →
          </Link>
        }
      >
        {shown.length === 0 ? (
          <Empty>
            No partners yet.{" "}
            {user.isOwner ? (
              <Link href="/admin/finance/partners" className="text-gold underline">
                Add the partners and their shares
              </Link>
            ) : (
              "The owner adds partners in Finance → Partners."
            )}
          </Empty>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {shown.map((b) => {
              const share = thisMonthShares[b.partner.id] ?? 0;
              return (
                <div key={b.partner.id} className="rounded-lg border border-parchment bg-cream/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{b.partner.name}</p>
                    <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] text-cream">{formatShare(shareBpsIn(b.partner.id, b.partner.shareBps))}</span>
                  </div>
                  <p className="mt-3 text-[11px] uppercase tracking-[0.14em] text-ink-soft">{share < 0 ? "Share of loss" : "Share of profit"}</p>
                  <p className={`mt-1 text-2xl font-medium ${share < 0 ? "text-wine" : ""}`}>{formatPrice(share)}</p>
                  <div className="mt-3 border-t border-parchment pt-2.5 text-xs text-ink-soft">
                    Account balance{" "}
                    <span className={`font-medium ${b.balanceCents < 0 ? "text-wine" : "text-ink"}`}>{formatPrice(b.balanceCents)}</span>
                    <span className="block text-[11px]">What the business owes them overall</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {balances.unassignedProfitCents !== 0 && (
          <p className="mt-3 text-[11px] text-ink-soft">
            {`${formatPrice(balances.unassignedProfitCents)} of profit is from months before the partners' “partner since” dates, so it isn't split.`}
          </p>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profit & loss */}
        <Panel title={`Profit & loss · ${monthLabel(month)}`}>
          <ul className="divide-y divide-parchment/70 text-sm">
            {pl.map((r) => (
              <li key={r.label} className="flex items-baseline justify-between gap-4 py-2.5">
                <span>
                  {r.sign && <span className="mr-1.5 text-ink-soft">{r.sign}</span>}
                  {r.label}
                  {r.note && <span className="block text-[11px] text-ink-soft">{r.note}</span>}
                </span>
                <span className="tabular-nums">{formatPrice(r.cents)}</span>
              </li>
            ))}
            <li className="flex items-baseline justify-between gap-4 pt-3 text-base font-medium">
              <span>= Net profit</span>
              <span className={`tabular-nums ${s.netProfitCents < 0 ? "text-wine" : ""}`}>{formatPrice(s.netProfitCents)}</span>
            </li>
          </ul>
          <p className="mt-3 text-[11px] text-ink-soft">
            {method === "COGS" ? "Accurate method (cost of items sold)." : "Simple method: money in − money out."}{" "}
            {user.isOwner && (
              <Link href="/admin/finance/settings" className="underline">
                Change
              </Link>
            )}
          </p>
        </Panel>

        {/* Where the money went */}
        <Panel
          title="Where the money went"
          action={
            <Link href={`/admin/finance/expenses?month=${month}`} className="text-xs text-gold hover:underline">
              All records →
            </Link>
          }
        >
          {s.expenses.byCategory.length === 0 ? (
            <Empty>No expenses recorded for {monthLabel(month)}.</Empty>
          ) : (
            <BarList
              format={formatPrice}
              rows={s.expenses.byCategory.map((c) => {
                const budget = settings.budgets[c.key];
                return {
                  label: (
                    <Link href={`/admin/finance/expenses?month=${month}&category=${c.key}`} className="hover:underline">
                      {c.label}
                    </Link>
                  ),
                  value: c.cents,
                  note: budget ? `${Math.round((c.cents / budget) * 100)}% of budget` : undefined,
                };
              })}
            />
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Last 6 months */}
        <Panel title="Last 6 months" bodyClassName="">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-parchment text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                  <th className="px-5 py-2.5 font-medium">Month</th>
                  <th className="px-3 py-2.5 text-right font-medium">Sales</th>
                  <th className="px-3 py-2.5 text-right font-medium">Expenses</th>
                  <th className="px-5 py-2.5 font-medium">Net profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-parchment/70">
                {[...series].reverse().map(({ key, summary: m }) => (
                  <tr key={key} className={key === month ? "bg-cream-dark/40" : ""}>
                    <td className="px-5 py-2.5">
                      <Link href={key === current ? "/admin/finance" : `/admin/finance?month=${key}`} className="hover:underline">
                        {monthLabel(key, true)}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatPrice(m.orders.revenueCents)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatPrice(m.expenses.totalCents)}</td>
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-3">
                        <span className={`w-24 shrink-0 tabular-nums ${m.netProfitCents < 0 ? "text-wine" : ""}`}>{formatPrice(m.netProfitCents)}</span>
                        <span className="h-1.5 flex-1 rounded-full bg-cream-dark">
                          <span
                            className={`block h-full rounded-full ${m.netProfitCents < 0 ? "bg-ink-soft/50" : "bg-[#9b3550]"}`}
                            style={{ width: `${m.netProfitCents === 0 ? 0 : Math.max((Math.abs(m.netProfitCents) / maxProfit) * 100, 3)}%` }}
                          />
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {/* Best sellers */}
        <Panel title={`Best sellers · ${monthLabel(month, true)}`}>
          {s.topProducts.length === 0 ? (
            <Empty>No sales yet this month.</Empty>
          ) : (
            <BarList format={formatPrice} rows={s.topProducts.slice(0, 6).map((p) => ({ label: p.name, value: p.revenueCents, note: `×${p.quantity}` }))} />
          )}
        </Panel>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-ink-soft">
        <a href={`/api/admin/finance/export?month=${month}`} className="btn-outline !px-4 !py-2 !text-[10px]">
          Download {monthLabel(month, true)} spreadsheet
        </a>
        <Link href={`/admin/finance/reports/${month}`} className="btn-outline !px-4 !py-2 !text-[10px]">
          Printable report
        </Link>
        {s.capital.contributionsCents + s.capital.withdrawalsCents > 0 && (
          <span>
            Partners put in {formatPrice(s.capital.contributionsCents)} and took out {formatPrice(s.capital.withdrawalsCents)} this month{" "}
            <Pill>not profit</Pill>
          </span>
        )}
      </div>
    </div>
  );
}
