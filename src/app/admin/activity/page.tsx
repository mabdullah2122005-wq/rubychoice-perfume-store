import Link from "@/components/admin/AdminLink";
import { db } from "@/lib/db";
import { param, pageParam, type SearchParams } from "@/lib/admin-data";
import { getBackOfficeUser } from "@/lib/staff";
import { visibleAreas } from "@/lib/activity";
import { redirect } from "next/navigation";
import { PageHeader, Panel, Empty, Pagination } from "@/components/admin/ui";

export const metadata = { title: "Activity" };

const PER_PAGE = 50;
const AREA_LABELS: Record<string, string> = {
  orders: "Orders",
  products: "Products & stock",
  finance: "Money",
  discounts: "Discounts",
  marketing: "Marketing",
  reviews: "Reviews",
  inbox: "Messages",
  customers: "Customers",
  general: "Store",
};
const AREA_DOT: Record<string, string> = {
  orders: "bg-emerald-600",
  products: "bg-amber-500",
  finance: "bg-[#7a1f33]",
  discounts: "bg-sky-600",
  marketing: "bg-violet-600",
  reviews: "bg-yellow-500",
  inbox: "bg-teal-600",
  customers: "bg-indigo-500",
  general: "bg-ink-soft",
};

const dayHeading = (d: Date) =>
  new Intl.DateTimeFormat("en-PK", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Karachi" }).format(d);
const time = (d: Date) => new Intl.DateTimeFormat("en-PK", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" }).format(d);
const dayKey = (d: Date) => new Date(d.getTime() + 5 * 3600_000).toISOString().slice(0, 10);

/** Everything that happens in the business, newest first. */
export default async function ActivityPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await getBackOfficeUser();
  if (!user) redirect("/login?next=/admin/activity");
  const sp = await searchParams;
  const areas = await visibleAreas(user);
  const area = param(sp, "area");
  const filterArea = area && areas.includes(area) ? area : undefined;
  const page = pageParam(sp);
  const where = { area: filterArea ? filterArea : { in: areas } };

  const [events, total, counts] = await Promise.all([
    db.activityEvent.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    db.activityEvent.count({ where }),
    db.activityEvent.groupBy({ by: ["area"], where: { area: { in: areas } }, _count: true }),
  ]);
  const groups: { key: string; label: string; items: typeof events }[] = [];
  for (const e of events) {
    const k = dayKey(e.createdAt);
    const last = groups[groups.length - 1];
    if (last?.key === k) last.items.push(e);
    else groups.push({ key: k, label: dayHeading(e.createdAt), items: [e] });
  }
  const href = (over: { area?: string; page?: number }) => {
    const s = new URLSearchParams();
    const a = "area" in over ? over.area : filterArea;
    if (a) s.set("area", a);
    if (over.page && over.page > 1) s.set("page", String(over.page));
    const str = s.toString();
    return `/admin/activity${str ? `?${str}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity"
        subtitle="Everything that happens in the business: orders, money, stock and changes made by the team. Partners also get these by email."
      />

      <div className="flex flex-wrap gap-1.5 text-xs">
        <Link href={href({ area: undefined })} className={`rounded-full border px-3 py-1.5 ${!filterArea ? "border-ink bg-ink text-cream" : "border-parchment bg-surface hover:border-ink/40"}`}>
          Everything
        </Link>
        {areas
          .filter((a) => counts.some((c) => c.area === a))
          .map((a) => (
            <Link
              key={a}
              href={href({ area: a })}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 ${filterArea === a ? "border-ink bg-ink text-cream" : "border-parchment bg-surface hover:border-ink/40"}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${AREA_DOT[a] ?? "bg-ink-soft"}`} />
              {AREA_LABELS[a] ?? a} ({counts.find((c) => c.area === a)?._count ?? 0})
            </Link>
          ))}
      </div>

      <Panel bodyClassName="">
        {events.length === 0 ? (
          <Empty>Nothing yet. New orders, expenses and changes will appear here as they happen.</Empty>
        ) : (
          groups.map((g) => (
            <div key={g.key}>
              <p className="sticky top-14 z-10 border-b border-parchment bg-surface/95 px-5 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-soft backdrop-blur">
                {g.label}
              </p>
              <ul className="divide-y divide-parchment/70">
                {g.items.map((e) => {
                  const body = (
                    <div className="flex gap-4 px-5 py-3.5">
                      <span className="w-16 shrink-0 pt-0.5 text-xs text-ink-soft">{time(e.createdAt)}</span>
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${AREA_DOT[e.area] ?? "bg-ink-soft"}`} aria-hidden="true" />
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="font-medium">{e.title}</p>
                        {e.body && <p className="mt-0.5 whitespace-pre-line text-xs leading-relaxed text-ink-soft">{e.body}</p>}
                        <p className="mt-1 text-[11px] text-ink-soft/80">
                          {AREA_LABELS[e.area] ?? e.area}
                          {e.actor ? ` · by ${e.actor}` : ""}
                        </p>
                      </div>
                    </div>
                  );
                  return (
                    <li key={e.id}>
                      {e.href ? (
                        <Link href={e.href} className="block hover:bg-cream-dark/40">
                          {body}
                        </Link>
                      ) : (
                        body
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
        <Pagination page={page} pages={Math.ceil(total / PER_PAGE)} href={(p) => href({ page: p })} />
      </Panel>
    </div>
  );
}
