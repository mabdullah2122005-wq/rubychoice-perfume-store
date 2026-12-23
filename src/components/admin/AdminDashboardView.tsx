import Link from "@/components/admin/AdminLink";
import type { DashboardData, HomeAccess } from "@/lib/admin-dashboard";
import { formatPrice, formatOrderNumber } from "@/lib/format";
import { PKT_OFFSET } from "@/lib/admin-utils";
import { Panel, Stat, StatusBadge, Table, Empty } from "./ui";
import SalesChart from "./SalesChart";
import WishlistPanel from "./WishlistPanel";

function greeting() {
  const hour = new Date(Date.now() + PKT_OFFSET).getUTCHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

const ago = (d: Date) => {
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 60) return `${Math.max(mins, 1)}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
};

export default function AdminDashboardView({
  data,
  can,
  denied,
  allWishlist = false,
}: {
  data: DashboardData;
  can: HomeAccess;
  denied?: boolean;
  /** Show every saved product instead of the top few. */
  allWishlist?: boolean;
}) {
  const { todo, analytics } = data;
  const vs = "vs previous 30 days";

  const tasks = [
    { show: todo.needsAction > 0, href: "/admin/orders", n: todo.needsAction, text: `order${todo.needsAction === 1 ? "" : "s"} to confirm, pack or ship`, note: todo.pending ? `${todo.pending} waiting for the customer's yes` : undefined },
    { show: todo.abandoned > 0, href: "/admin/checkouts", n: todo.abandoned, text: `abandoned checkout${todo.abandoned === 1 ? "" : "s"} this week to follow up` },
    { show: todo.outOfStock > 0, href: "/admin/inventory?view=out", n: todo.outOfStock, text: `product${todo.outOfStock === 1 ? " is" : "s are"} sold out` },
    { show: todo.lowStock > 0, href: "/admin/inventory?view=low", n: todo.lowStock, text: `product${todo.lowStock === 1 ? " is" : "s are"} running low` },
    { show: todo.waitingForRestock > 0, href: "/admin/inventory?view=waiting", n: todo.waitingForRestock, text: `customer${todo.waitingForRestock === 1 ? " is" : "s are"} waiting for a restock` },
    { show: todo.messagesThisWeek > 0, href: "/admin/messages", n: todo.messagesThisWeek, text: `new message${todo.messagesThisWeek === 1 ? "" : "s"} this week` },
    { show: todo.lowReviews > 0, href: "/admin/reviews?rating=low", n: todo.lowReviews, text: `low review${todo.lowReviews === 1 ? "" : "s"} this week` },
  ].filter((t) => t.show);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-[1.75rem] leading-tight sm:text-3xl">{greeting()}</h1>
          <p className="mt-1 text-sm text-ink-soft">
            {analytics ? "Here's what needs you today, and how the last 30 days went." : "Here's what needs you today."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can.products && <Link href="/admin/products/new" className="btn-dark !px-4 !py-2 !text-[10px]">+ Add product</Link>}
          {can.discounts && <Link href="/admin/coupons" className="btn-outline !px-4 !py-2 !text-[10px]">Create discount</Link>}
          {can.marketing && <Link href="/admin/marketing" className="btn-outline !px-4 !py-2 !text-[10px]">Marketing</Link>}
        </div>
      </div>

      {denied && (
        <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          You don&apos;t have access to that page. Ask the store owner if you need it.
        </p>
      )}

      {data.storeClosed && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-wine/30 bg-wine/5 px-4 py-3 text-sm">
          <span className="h-2 w-2 shrink-0 rounded-full bg-wine" aria-hidden="true" />
          <span>
            Your store is <strong>not open to the public</strong> yet ({data.settings.mode === "MAINTENANCE" ? "maintenance" : "coming soon"} page is showing).
          </span>
          {can.owner && (
            <Link href="/admin/settings" className="ml-auto text-xs uppercase tracking-widest text-wine underline">
              Open the store
            </Link>
          )}
        </div>
      )}

      {/* To do */}
      <Panel title="To do" bodyClassName="">
        {tasks.length === 0 ? (
          <p className="px-5 py-4 text-sm text-ink-soft">
            <span className="mr-2 text-emerald-700" aria-hidden="true">✓</span>All caught up. No orders waiting, stock is fine, inbox is clear.
          </p>
        ) : (
          <ul className="divide-y divide-parchment/70">
            {tasks.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="flex items-center gap-3 px-5 py-3 text-sm transition hover:bg-cream/60">
                  <span className="min-w-8 rounded-full bg-ink px-2 py-0.5 text-center text-xs font-medium text-cream">{t.n}</span>
                  <span className="flex-1">
                    {t.text}
                    {t.note && <span className="ml-2 text-xs text-ink-soft">({t.note})</span>}
                  </span>
                  <span className="text-ink-soft" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* 30-day snapshot */}
      {analytics && (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sales · 30 days" value={formatPrice(analytics.kpis.sales.value)} change={analytics.kpis.sales.change} hint={vs} href="/admin/analytics" />
        <Stat label="Orders · 30 days" value={analytics.kpis.orders.value.toLocaleString("en-PK")} change={analytics.kpis.orders.change} hint={vs} href="/admin/analytics" />
        <Stat label="Average order" value={formatPrice(analytics.kpis.aov.value)} change={analytics.kpis.aov.change} hint={vs} href="/admin/analytics" />
        <Stat
          label="Returning customers"
          value={`${analytics.kpis.returningRate.value}%`}
          change={analytics.kpis.returningRate.change}
          unit=" pts"
          hint={`${analytics.returning} of ${analytics.kpis.customers.value}`}
          href={can.customers ? "/admin/customers?segment=repeat" : undefined}
        />
      </div>
      )}

      {data.wishlist && (
        <WishlistPanel data={data.wishlist} names={can.customers} editable={can.products} showAll={allWishlist} ago={ago} />
      )}

      {analytics && (
        <Panel
          title="Sales per day · last 30 days"
          action={<Link href="/admin/analytics" className="text-xs text-gold-dark hover:underline">Analytics →</Link>}
        >
          <SalesChart points={analytics.series} />
        </Panel>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {can.orders && (
        <Panel title="Recent orders" bodyClassName="" action={<Link href="/admin/orders?status=all" className="text-xs text-gold-dark hover:underline">All orders →</Link>}>
          {data.recentOrders.length === 0 ? (
            <Empty>No orders yet. They&apos;ll appear here the moment someone checks out.</Empty>
          ) : (
            <Table head={["Order", "Customer", "Status", "Total"]} minWidth={440}>
              {data.recentOrders.map((o) => (
                <tr key={o.id} className="hover:bg-cream/60">
                  <td>
                    <Link href={`/admin/orders/${o.id}`} className="font-mono text-[13px] font-medium hover:underline">
                      {formatOrderNumber(o.orderNumber)}
                    </Link>
                    <p className="text-[11px] text-ink-soft">{ago(o.createdAt)}</p>
                  </td>
                  <td className="max-w-[180px]">
                    <p className="truncate">{o.shippingName}</p>
                    <p className="truncate text-xs text-ink-soft">{o.city}</p>
                  </td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="whitespace-nowrap font-medium tabular-nums">{formatPrice(o.totalCents)}</td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>
        )}

        {analytics && (
        <Panel title="Best sellers · 30 days" bodyClassName="" action={<Link href="/admin/analytics" className="text-xs text-gold-dark hover:underline">More →</Link>}>
          {analytics.products.length === 0 ? (
            <Empty>No sales in the last 30 days yet.</Empty>
          ) : (
            <Table head={["Product", "Sold", "Sales"]} minWidth={360}>
              {analytics.products.slice(0, 6).map((p) => (
                <tr key={p.key}>
                  <td className="max-w-[220px] truncate">{p.label}</td>
                  <td className="tabular-nums text-ink-soft">{p.count}</td>
                  <td className="whitespace-nowrap font-medium tabular-nums">{formatPrice(p.cents)}</td>
                </tr>
              ))}
            </Table>
          )}
        </Panel>
        )}

        {can.products && (
        <Panel title="Stock alerts" bodyClassName="" action={<Link href="/admin/inventory" className="text-xs text-gold-dark hover:underline">Inventory →</Link>}>
          {data.lowStockProducts.length === 0 ? (
            <Empty>
              {data.catalog.published === 0 ? (
                <>
                  No live products yet.{" "}
                  <Link href="/admin/products/new" className="text-gold-dark underline-offset-2 hover:underline">
                    Add a product
                  </Link>
                </>
              ) : (
                `All ${data.catalog.published} live products are well stocked.`
              )}
            </Empty>
          ) : (
            <ul className="divide-y divide-parchment/70">
              {data.lowStockProducts.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <Link href={`/admin/products/${p.id}/edit`} className="truncate hover:underline">
                    {p.name}
                  </Link>
                  <span className={p.stock <= 0 ? "shrink-0 font-medium text-wine" : "shrink-0 text-ink-soft"}>
                    {p.stock <= 0 ? "Sold out" : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        )}

        {can.inbox && (
        <Panel title="Latest messages" bodyClassName="" action={<Link href="/admin/messages" className="text-xs text-gold-dark hover:underline">Inbox →</Link>}>
          {data.recentMessages.length === 0 ? (
            <Empty>No contact messages yet.</Empty>
          ) : (
            <ul className="divide-y divide-parchment/70">
              {data.recentMessages.map((m) => (
                <li key={m.id} className="px-5 py-3 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate font-medium">{m.subject}</p>
                    <span className="shrink-0 text-[11px] text-ink-soft">{ago(m.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-ink-soft">
                    {m.name}: {m.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        )}
      </div>
    </div>
  );
}
