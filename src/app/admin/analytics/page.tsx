import Link from "@/components/admin/AdminLink";
import { formatPrice } from "@/lib/format";
import { RANGES } from "@/lib/admin-utils";
import { getAnalytics } from "@/lib/admin-analytics";
import type { SearchParams } from "@/lib/admin-data";
import { PageHeader, Panel, Stat, BarList, Table, Empty, StatusBadge } from "@/components/admin/ui";
import SalesChart from "@/components/admin/SalesChart";
import { can, requireArea } from "@/lib/staff";

export const metadata = { title: "Analytics" };

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await requireArea("analytics");
  const params = await searchParams;
  const data = await getAnalytics(params.range);
  const { kpis, range } = data;
  const vs = `vs previous ${range.days} days`;
  const grain = range.days <= 31 ? "per day" : range.days <= 120 ? "per week" : "per month";

  return (
    <div>
      <PageHeader
        title="Analytics"
        subtitle="Sales = every order except cancelled ones (COD orders count when placed). Times are Pakistan time."
        actions={
          <a href={`/api/admin/export/orders?status=all&range=${range.key}`} className="btn-outline !px-4 !py-2 !text-[10px]">
            Export these orders
          </a>
        }
      />

      {/* Date range — one row, scopes everything below */}
      <div className="mb-5 flex flex-wrap gap-1.5" role="group" aria-label="Date range">
        {RANGES.map((r) => (
          <Link
            key={r.key}
            href={r.key === "30" ? "/admin/analytics" : `/admin/analytics?range=${r.key}`}
            aria-current={r.key === range.key ? "true" : undefined}
            className={`rounded-full border px-3.5 py-1.5 text-xs transition ${
              r.key === range.key ? "border-ink bg-ink text-cream" : "border-parchment bg-surface text-ink-soft hover:border-ink/40 hover:text-ink"
            }`}
          >
            {r.label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sales" value={formatPrice(kpis.sales.value)} change={kpis.sales.change} hint={vs} />
        <Stat label="Orders" value={kpis.orders.value.toLocaleString("en-PK")} change={kpis.orders.change} hint={vs} />
        <Stat label="Average order" value={formatPrice(kpis.aov.value)} change={kpis.aov.change} hint={vs} />
        <Stat label="Items sold" value={kpis.units.value.toLocaleString("en-PK")} change={kpis.units.change} hint={vs} />
        <Stat label="Customers" value={kpis.customers.value.toLocaleString("en-PK")} change={kpis.customers.change} hint={vs} />
        <Stat
          label="Returning customers"
          value={`${kpis.returningRate.value}%`}
          change={kpis.returningRate.change}
          unit=" pts"
          hint={`${data.returning} bought before`}
        />
        <Stat label="Discounts given" value={formatPrice(kpis.discounts.value)} change={kpis.discounts.change} downIsGood="neutral" hint={vs} />
        <Stat
          label="Cancellation rate"
          value={`${kpis.cancelRate.value}%`}
          change={kpis.cancelRate.change}
          unit=" pts"
          downIsGood
          hint={`of ${data.totalOrders} orders placed`}
        />
      </div>

      <Panel className="mt-5" title={`Sales ${grain} · ${range.label.toLowerCase()}`}>
        <SalesChart points={data.series} />
      </Panel>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel
          title="Sales by channel"
          action={can(user, "marketing") ? <Link href="/admin/marketing" className="text-xs text-gold-dark hover:underline">Campaign links →</Link> : undefined}
        >
          <BarList rows={data.channels.map((r) => ({ label: r.label, value: r.cents, note: `${r.count} order${r.count === 1 ? "" : "s"}` }))} format={formatPrice} />
          <p className="mt-3 text-[11px] leading-snug text-ink-soft">
            From campaign links (utm tags), ad clicks and referring sites. &quot;Direct&quot; = typed address, saved link, or orders from before tracking began.
          </p>
        </Panel>

        <Panel title="Top campaigns">
          {data.campaigns.length === 0 ? (
            <Empty>No orders from tagged campaign links in this period. Build links on the Marketing page.</Empty>
          ) : (
            <BarList rows={data.campaigns.map((r) => ({ label: r.label, value: r.cents, note: `${r.count} order${r.count === 1 ? "" : "s"}` }))} format={formatPrice} />
          )}
        </Panel>

        <Panel title="Top products" bodyClassName="">
          {data.products.length === 0 ? (
            <Empty>No sales in this period yet.</Empty>
          ) : (
            <Table head={["Product", "Sold", "Sales"]} minWidth={360}>
              {data.products.map((p) => (
                <tr key={p.key}>
                  <td className="max-w-[240px] truncate">{p.label}</td>
                  <td className="tabular-nums text-ink-soft">{p.count}</td>
                  <td className="whitespace-nowrap font-medium tabular-nums">{formatPrice(p.cents)}</td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>

        <Panel title="Sales by category">
          <BarList rows={data.categories.map((r) => ({ label: r.label, value: r.cents, note: `${r.count} sold` }))} format={formatPrice} />
        </Panel>

        <Panel title="Top cities">
          <BarList rows={data.cities.map((r) => ({ label: r.label, value: r.cents, note: `${r.count} order${r.count === 1 ? "" : "s"}` }))} format={formatPrice} />
        </Panel>

        <Panel title="Sales by province">
          <BarList rows={data.provinces.map((r) => ({ label: r.label, value: r.cents, note: `${r.count} order${r.count === 1 ? "" : "s"}` }))} format={formatPrice} />
        </Panel>

        <Panel title="Payment methods">
          <BarList rows={data.payments.map((r) => ({ label: r.label, value: r.cents, note: `${r.count} order${r.count === 1 ? "" : "s"}` }))} format={formatPrice} />
        </Panel>

        <Panel
          title="Discounts"
          bodyClassName=""
          action={can(user, "discounts") ? <Link href="/admin/coupons" className="text-xs text-gold-dark hover:underline">Manage →</Link> : undefined}
        >
          {data.coupons.length + data.autoDiscounts.length === 0 ? (
            <Empty>No discounts used in this period.</Empty>
          ) : (
            <Table head={["Discount", "Uses", "Given", "Sales"]} minWidth={400}>
              {data.autoDiscounts.map((c) => (
                <tr key={`auto-${c.key}`}>
                  <td className="max-w-[200px]">
                    <span className="block truncate">{c.label}</span>
                    <span className="text-[11px] text-ink-soft">Automatic</span>
                  </td>
                  <td className="tabular-nums">{c.count}</td>
                  <td className="tabular-nums text-ink-soft">−{formatPrice(c.extra ?? 0)}</td>
                  <td className="font-medium tabular-nums">{formatPrice(c.cents)}</td>
                </tr>
              ))}
              {data.coupons.map((c) => (
                <tr key={c.key}>
                  <td className="font-mono text-[13px]">{c.label}</td>
                  <td className="tabular-nums">{c.count}</td>
                  <td className="tabular-nums text-ink-soft">−{formatPrice(c.extra ?? 0)}</td>
                  <td className="font-medium tabular-nums">{formatPrice(c.cents)}</td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>

        <Panel title="Orders by status" className="lg:col-span-2">
          {data.statuses.length === 0 ? (
            <Empty>No orders in this period yet.</Empty>
          ) : (
            <ul className="flex flex-wrap gap-x-6 gap-y-3">
              {data.statuses.map((s) => (
                <li key={s.status} className="flex items-center gap-2 text-sm">
                  <StatusBadge status={s.status} />
                  <span className="font-medium tabular-nums">{s.count}</span>
                  <span className="text-xs text-ink-soft">{Math.round((s.count / data.totalOrders) * 100)}%</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
