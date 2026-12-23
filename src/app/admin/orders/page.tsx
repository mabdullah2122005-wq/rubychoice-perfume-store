import Link from "@/components/admin/AdminLink";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice, formatOrderNumber } from "@/lib/format";
import { NEEDS_ACTION, waLink, orderConfirmMessage, tagsOf } from "@/lib/admin-utils";
import { ordersFilter, pageParam, type SearchParams } from "@/lib/admin-data";
import { PageHeader, Panel, Table, StatusBadge, SearchForm, Pagination, Empty, Pill } from "@/components/admin/ui";
import { requireArea } from "@/lib/staff";
import { orderLink } from "@/lib/order-link";

export const metadata = { title: "Orders" };

const PER_PAGE = 50;

// Filter tabs. "Needs action" = the queue an owner works through daily.
const tabs = [
  { key: "action", label: "Needs action" },
  { key: "all", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PAID", label: "Paid" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
];

const dateTime = (d: Date) =>
  d.toLocaleString("en-PK", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" });

/** Last WhatsApp message of a waiting order, e.g. "WhatsApp: read". */
function WaState({ status, last }: { status: string; last?: { direction: string; kind: string; status: string } }) {
  if (!last) return null;
  const text =
    last.direction === "IN"
      ? "WhatsApp: customer replied"
      : last.status === "FAILED"
        ? "WhatsApp: not delivered, call"
        : status === "PENDING"
          ? `WhatsApp: ${last.kind === "REMINDER" ? "reminder " : ""}${last.status === "READ" ? "read, no answer yet" : last.status === "DELIVERED" ? "delivered" : "sent"}`
          : null;
  if (!text) return null;
  return <span className={`mt-1 block text-[11px] ${last.status === "FAILED" ? "text-wine" : "text-emerald-800"}`}>{text}</span>;
}

function OrderFlags({ tags, note }: { tags: string[]; note: boolean }) {
  if (!tags.length && !note) return null;
  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {note && <Pill tone="warn">Note</Pill>}
      {tags.map((t) => (
        <span key={t} className="rounded-full bg-cream px-2 py-0.5 text-[10.5px] text-ink-soft">
          {t}
        </span>
      ))}
    </span>
  );
}

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireArea("orders");
  const params = await searchParams;
  const { q, tag, status, pay, where } = ordersFilter(params);
  const page = pageParam(params);

  const [orders, total, counts] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        items: { select: { name: true, quantity: true } },
        whatsapp: { orderBy: { createdAt: "desc" }, take: 1, select: { direction: true, kind: true, status: true } },
      },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    db.order.count({ where }),
    db.order.groupBy({ by: ["status"], _count: true }),
  ]);

  const countFor = (key: string) => {
    if (key === "all") return counts.reduce((s, c) => s + c._count, 0);
    if (key === "action")
      return counts.filter((c) => NEEDS_ACTION.includes(c.status)).reduce((s, c) => s + c._count, 0);
    return counts.find((c) => c.status === key)?._count ?? 0;
  };

  const qs = (over: Record<string, string | undefined>) => {
    const s = new URLSearchParams();
    const merged = { status, q, pay, tag, ...over };
    for (const [k, v] of Object.entries(merged)) if (v && !(k === "status" && v === "action" && !merged.q && !merged.tag)) s.set(k, v);
    const str = s.toString();
    return `/admin/orders${str ? `?${str}` : ""}`;
  };
  const exportHref = `/api/admin/export/orders?${new URLSearchParams(
    Object.entries({ status, q, pay, tag }).filter((e): e is [string, string] => Boolean(e[1]))
  )}`;

  return (
    <div>
      <PageHeader
        title="Orders"
        subtitle={`${countFor("action")} waiting for you · ${countFor("all")} all time`}
        actions={
          <>
            <Link href="/admin/orders/ship" className="btn-dark !px-4 !py-2 !text-[10px]">
              Add tracking numbers
            </Link>
            <a href={exportHref} className="btn-outline !px-4 !py-2 !text-[10px]">
              Export CSV
            </a>
          </>
        }
      />

      <Panel bodyClassName="">
        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-parchment px-3 pt-3">
          {tabs.map((tab) => {
            const active = status === tab.key;
            return (
              <Link
                key={tab.key}
                href={qs({ status: tab.key, page: undefined })}
                className={`whitespace-nowrap rounded-t-md border-b-2 px-3 pb-2.5 pt-1.5 text-[13px] transition ${
                  active ? "border-ink font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                {tab.label}
                <span className="ml-1.5 text-[11px] text-ink-soft/70">{countFor(tab.key)}</span>
              </Link>
            );
          })}
        </div>

        {/* Search + payment filter */}
        <div className="flex flex-col gap-3 border-b border-parchment px-5 py-3 sm:flex-row sm:items-center">
          <SearchForm
            action="/admin/orders"
            q={q}
            placeholder="Order #, name, phone, city, SKU or tracking no."
            hidden={{ status: q || tag || status !== "action" ? status : undefined, pay, tag }}
          />
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-ink-soft">Payment:</span>
            {[undefined, ...site.paymentMethods].map((m) => (
              <Link
                key={m ?? "any"}
                href={qs({ pay: m, page: undefined })}
                className={`rounded-full border px-2.5 py-1 ${
                  pay === m ? "border-ink bg-ink text-cream" : "border-parchment text-ink-soft hover:border-ink/40"
                }`}
              >
                {m ?? "Any"}
              </Link>
            ))}
            {tag && (
              <Link href={qs({ tag: undefined, page: undefined })} className="ml-2 rounded-full border border-ink bg-ink px-2.5 py-1 text-cream" title="Remove tag filter">
                Tag: {tag} ×
              </Link>
            )}
          </div>
        </div>

        {orders.length === 0 ? (
          <Empty>{q ? `No orders match “${q}”.` : tag ? `No orders tagged “${tag}” in this view.` : "No orders in this view."}</Empty>
        ) : (
          <>
          {/* Phones: one tappable card per order */}
          <ul className="divide-y divide-parchment/70 sm:hidden">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="block px-4 py-3 active:bg-cream">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[13px] font-medium">{formatOrderNumber(o.orderNumber)}</span>
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">
                      {o.shippingName} <span className="text-ink-soft">· {o.city}</span>
                    </span>
                    <span className="shrink-0 font-medium">{formatPrice(o.totalCents)}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {dateTime(o.createdAt)} · {o.paymentMethod}
                  </p>
                  <WaState status={o.status} last={o.whatsapp[0]} />
                  <OrderFlags tags={tagsOf(o.tags)} note={Boolean(o.customerNote)} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden sm:block">
          <Table head={["Order", "Date", "Customer", "Payment", "Items", "Total", "Status", ""]}>
            {orders.map((o) => {
              const units = o.items.reduce((s, i) => s + i.quantity, 0);
              const wa = o.status === "PENDING" && o.paymentMethod === "COD" && !o.whatsapp[0] ? waLink(o.phone, orderConfirmMessage({ ...o, link: orderLink(o) })) : null;
              return (
                <tr key={o.id} className="hover:bg-cream/60">
                  <td>
                    <Link href={`/admin/orders/${o.id}`} className="whitespace-nowrap font-mono text-[13px] font-medium hover:underline">
                      {formatOrderNumber(o.orderNumber)}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap text-ink-soft">{dateTime(o.createdAt)}</td>
                  <td className="max-w-[220px]">
                    <p className="truncate">{o.shippingName}</p>
                    <p className="truncate text-xs text-ink-soft">{o.city}{o.phone ? ` · ${o.phone}` : ""}</p>
                    <OrderFlags tags={tagsOf(o.tags)} note={Boolean(o.customerNote)} />
                  </td>
                  <td>
                    <Pill tone={o.paymentMethod === "COD" ? "neutral" : "good"}>{o.paymentMethod}</Pill>
                  </td>
                  <td className="text-ink-soft">{units}</td>
                  <td className="whitespace-nowrap font-medium tabular-nums">{formatPrice(o.totalCents)}</td>
                  <td>
                    <StatusBadge status={o.status} />
                    <WaState status={o.status} last={o.whatsapp[0]} />
                  </td>
                  <td className="whitespace-nowrap text-right">
                    {wa && (
                      <a
                        href={wa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mr-3 text-xs text-emerald-800 hover:underline"
                        title="Confirm this order on WhatsApp"
                      >
                        WhatsApp
                      </a>
                    )}
                    <Link href={`/admin/orders/${o.id}`} className="text-xs uppercase tracking-wider text-gold-dark hover:underline">
                      Open
                    </Link>
                  </td>
                </tr>
              );
            })}
          </Table>
          </div>
          </>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER_PAGE)} href={(p) => qs({ page: String(p) })} />
      </Panel>
    </div>
  );
}
