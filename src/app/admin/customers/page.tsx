import Link from "@/components/admin/AdminLink";
import { formatPrice, formatDate } from "@/lib/format";
import { waLink } from "@/lib/admin-utils";
import { getCustomers, filterCustomers, pageParam, CUSTOMER_SEGMENTS, type SearchParams } from "@/lib/admin-data";
import { PageHeader, Panel, Table, SearchForm, Pagination, Empty, Pill, Stat } from "@/components/admin/ui";
import { requireArea } from "@/lib/staff";

export const metadata = { title: "Customers" };

const PER_PAGE = 50;
const SORTS = [
  { key: "recent", label: "Last order" },
  { key: "spent", label: "Total spent" },
  { key: "orders", label: "Orders" },
  { key: "name", label: "Name" },
];

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireArea("customers");
  const params = await searchParams;
  const all = await getCustomers();
  const { q, segment, sort, list } = filterCustomers(all, params);
  const page = pageParam(params);
  const rows = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const buyers = all.filter((c) => c.orders > 0);
  const repeat = buyers.filter((c) => c.orders > 1).length;
  const revenue = buyers.reduce((s, c) => s + c.spentCents, 0);

  const qs = (over: Record<string, string | undefined>) => {
    const s = new URLSearchParams();
    const merged = { q, segment: segment === "all" ? undefined : segment, sort: sort === "recent" ? undefined : sort, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) s.set(k, v);
    const str = s.toString();
    return `/admin/customers${str ? `?${str}` : ""}`;
  };
  const exportHref = `/api/admin/export/customers${qs({ page: undefined }).replace("/admin/customers", "")}`;

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Everyone who has ordered or made an account. Click a customer to see their orders."
        actions={
          <a href={exportHref} className="btn-outline !px-4 !py-2 !text-[10px]">
            Export CSV
          </a>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Customers" value={String(all.length)} hint={`${buyers.length} have ordered`} />
        <Stat
          label="Repeat rate"
          value={buyers.length ? `${Math.round((repeat / buyers.length) * 100)}%` : "—"}
          hint={`${repeat} ordered twice or more`}
        />
        <Stat label="Avg lifetime value" value={buyers.length ? formatPrice(revenue / buyers.length) : "—"} hint="Per buying customer" />
        <Stat label="Subscribers" value={String(all.filter((c) => c.subscribed).length)} hint="In this list (newsletter)" />
      </div>

      <Panel bodyClassName="">
        <div className="flex gap-1 overflow-x-auto border-b border-parchment px-3 pt-3">
          {CUSTOMER_SEGMENTS.map((s) => {
            const active = segment === s.key;
            return (
              <Link
                key={s.key}
                href={qs({ segment: s.key === "all" ? undefined : s.key, page: undefined })}
                className={`whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1.5 text-[13px] transition ${
                  active ? "border-ink font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                {s.label}
              </Link>
            );
          })}
        </div>
        <div className="flex flex-col gap-3 border-b border-parchment px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchForm
            action="/admin/customers"
            q={q}
            placeholder="Name, email, phone or city"
            hidden={{ segment: segment === "all" ? undefined : segment, sort: sort === "recent" ? undefined : sort }}
          />
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-ink-soft">Sort:</span>
            {SORTS.map((s) => (
              <Link
                key={s.key}
                href={qs({ sort: s.key === "recent" ? undefined : s.key, page: undefined })}
                className={`rounded-full border px-2.5 py-1 ${
                  sort === s.key ? "border-ink bg-ink text-cream" : "border-parchment text-ink-soft hover:border-ink/40"
                }`}
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <Empty>{q ? `No customers match “${q}”.` : "No customers in this segment yet."}</Empty>
        ) : (
          <>
          <ul className="divide-y divide-parchment/70 sm:hidden">
            {rows.map((c) => (
              <li key={c.email}>
                <Link href={`/admin/customers/${encodeURIComponent(c.email)}`} className="block px-4 py-3 active:bg-cream">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-medium">{c.name || c.email}</span>
                    <span className="shrink-0 font-medium">{formatPrice(c.spentCents)}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-ink-soft">
                    {c.orders} order{c.orders === 1 ? "" : "s"}
                    {c.city ? ` · ${c.city}` : ""}
                    {c.lastOrder ? ` · last ${formatDate(c.lastOrder)}` : ""}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden sm:block">
          <Table head={["Customer", "Location", "Orders", "Spent", "Last order", ""]}>
            {rows.map((c) => {
              const wa = waLink(c.phone);
              return (
                <tr key={c.email} className="hover:bg-cream/60">
                  <td className="max-w-[260px]">
                    <Link href={`/admin/customers/${encodeURIComponent(c.email)}`} className="block truncate font-medium hover:underline">
                      {c.name || c.email}
                    </Link>
                    <p className="truncate text-xs text-ink-soft">{c.email}</p>
                    <div className="mt-1 flex gap-1">
                      {c.orders > 1 && <Pill tone="good">Repeat</Pill>}
                      {c.registered && <Pill>Account</Pill>}
                      {c.subscribed && <Pill tone="warn">Subscriber</Pill>}
                    </div>
                  </td>
                  <td className="text-ink-soft">
                    {c.city || "—"}
                    {c.phone && <p className="text-xs">{c.phone}</p>}
                  </td>
                  <td className="tabular-nums">{c.orders}</td>
                  <td className="whitespace-nowrap font-medium tabular-nums">{formatPrice(c.spentCents)}</td>
                  <td className="whitespace-nowrap text-ink-soft">{c.lastOrder ? formatDate(c.lastOrder) : "—"}</td>
                  <td className="whitespace-nowrap text-right">
                    {wa && (
                      <a href={wa} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-800 hover:underline">
                        WhatsApp
                      </a>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
          </div>
          </>
        )}
        <Pagination page={page} pages={Math.ceil(list.length / PER_PAGE)} href={(p) => qs({ page: String(p) })} />
      </Panel>
    </div>
  );
}
