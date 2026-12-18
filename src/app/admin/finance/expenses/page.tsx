import Link from "@/components/admin/AdminLink";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { param, pageParam, type SearchParams } from "@/lib/admin-data";
import { requireArea } from "@/lib/staff";
import { firstActivityMonth } from "@/lib/finance";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  categoryLabel,
  dayKeyOf,
  isMonthKey,
  monthKeyOf,
  monthLabel,
  monthRange,
  type PaymentMethodKey,
} from "@/lib/finance-shared";
import { PageHeader, Panel, Empty, Pill, Pagination } from "@/components/admin/ui";
import DeleteButton from "@/components/admin/DeleteButton";
import MonthNav from "@/components/admin/finance/MonthNav";
import FinanceEntryForm, { type EntryInitial } from "@/components/admin/finance/FinanceEntryForm";

export const metadata = { title: "Expenses & income" };

const PER_PAGE = 60;
const shortDay = (d: Date) => new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", timeZone: "Asia/Karachi" }).format(d);

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireArea("finance");
  const sp = await searchParams;
  const current = monthKeyOf(new Date());
  const rawMonth = param(sp, "month");
  const month = isMonthKey(rawMonth) && rawMonth <= current ? rawMonth : current;
  const type = param(sp, "type") === "INCOME" ? "INCOME" : param(sp, "type") === "EXPENSE" ? "EXPENSE" : undefined;
  const category = param(sp, "category");
  const q = param(sp, "q");
  const editId = param(sp, "edit");
  const page = pageParam(sp);
  const { start, end } = monthRange(month);

  const where: Prisma.FinanceEntryWhereInput = {
    date: { gte: start, lt: end },
    ...(type ? { type } : {}),
    ...(category ? { category } : {}),
    ...(q
      ? { OR: [{ description: { contains: q, mode: "insensitive" } }, { vendor: { contains: q, mode: "insensitive" } }] }
      : {}),
  };
  const [entries, total, totals, partners, first, editing] = await Promise.all([
    db.financeEntry.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: { paidByPartner: { select: { name: true } } },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    db.financeEntry.count({ where }),
    db.financeEntry.groupBy({ by: ["type"], where: { date: { gte: start, lt: end } }, _sum: { amountCents: true }, _count: true }),
    db.partner.findMany({ where: { active: true }, orderBy: { createdAt: "asc" }, select: { id: true, name: true } }),
    firstActivityMonth(),
    editId ? db.financeEntry.findUnique({ where: { id: editId } }) : null,
  ]);
  const fileIds = [...entries.map((e) => e.fileId), editing?.fileId].filter((x): x is string => Boolean(x));
  const files = fileIds.length ? await db.storedFile.findMany({ where: { id: { in: fileIds } }, select: { id: true, name: true } }) : [];
  const fileName = new Map(files.map((f) => [f.id, f.name]));
  const spent = totals.find((t) => t.type === "EXPENSE");
  const received = totals.find((t) => t.type === "INCOME");

  const qs = (over: Record<string, string | undefined>) => {
    const s = new URLSearchParams();
    const merged = { month: month === current ? undefined : month, type, category, q, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) s.set(k, v);
    const str = s.toString();
    return `/admin/finance/expenses${str ? `?${str}` : ""}`;
  };
  const listHref = qs({});
  const initial: EntryInitial | undefined = editing
    ? {
        id: editing.id,
        type: editing.type === "INCOME" ? "INCOME" : "EXPENSE",
        date: dayKeyOf(editing.date),
        category: editing.category,
        description: editing.description,
        amountCents: editing.amountCents,
        method: editing.method,
        vendor: editing.vendor,
        paidByPartnerId: editing.paidByPartnerId,
        recurring: editing.recurring,
        file: editing.fileId ? { id: editing.fileId, name: fileName.get(editing.fileId) ?? "Attachment" } : null,
      }
    : undefined;
  // Partners who left can still be shown on old entries being edited.
  const partnerOptions =
    editing?.paidByPartnerId && !partners.some((p) => p.id === editing.paidByPartnerId)
      ? [...partners, ...(await db.partner.findMany({ where: { id: editing.paidByPartnerId }, select: { id: true, name: true } }))]
      : partners;

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/admin/finance", label: "Finance" }}
        title="Expenses & income"
        subtitle="Every rupee spent, and money that came in outside the website. Website orders are added automatically."
        actions={<MonthNav month={month} current={current} first={first} href={(m) => qs({ month: m === current ? undefined : m, edit: undefined })} />}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-parchment bg-surface p-4">
          <p className="text-[11px] uppercase tracking-[0.14em] text-ink-soft">Spent · {monthLabel(month, true)}</p>
          <p className="mt-1.5 text-2xl font-medium">{formatPrice(spent?._sum.amountCents ?? 0)}</p>
          <p className="text-xs text-ink-soft">{(spent?._count ?? 0) === 1 ? "1 record" : `${spent?._count ?? 0} records`}</p>
        </div>
        <div className="rounded-lg border border-parchment bg-surface p-4">
          <p className="text-[11px] uppercase tracking-[0.14em] text-ink-soft">Other income</p>
          <p className="mt-1.5 text-2xl font-medium">{formatPrice(received?._sum.amountCents ?? 0)}</p>
          <p className="text-xs text-ink-soft">{(received?._count ?? 0) === 1 ? "1 record" : `${received?._count ?? 0} records`}</p>
        </div>
        <div className="col-span-2 flex items-center rounded-lg border border-dashed border-parchment p-4 text-xs leading-relaxed text-ink-soft sm:col-span-1">
          Tip: add expenses the same day, and attach a photo of the bill. Every partner sees each record instantly.
        </div>
      </div>

      {initial ? (
        <FinanceEntryForm key={initial.id} partners={partnerOptions} today={dayKeyOf(new Date())} initial={initial} cancelHref={listHref} />
      ) : (
        <FinanceEntryForm partners={partners} today={dayKeyOf(new Date())} />
      )}

      <Panel bodyClassName="">
        <form action="/admin/finance/expenses" className="flex flex-wrap items-end gap-2 border-b border-parchment px-5 py-3.5">
          {month !== current && <input type="hidden" name="month" value={month} />}
          <select name="type" defaultValue={type ?? ""} className="field !w-auto !py-2 text-sm" aria-label="Type">
            <option value="">Spent and received</option>
            <option value="EXPENSE">Only money spent</option>
            <option value="INCOME">Only money received</option>
          </select>
          <select name="category" defaultValue={category ?? ""} className="field !w-auto !py-2 text-sm" aria-label="Category">
            <option value="">All categories</option>
            <optgroup label="Spent">
              {Object.entries(EXPENSE_CATEGORIES).map(([k, c]) => (
                <option key={k} value={k}>
                  {c.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Received">
              {Object.entries(INCOME_CATEGORIES).map(([k, c]) => (
                <option key={k} value={k}>
                  {c.label}
                </option>
              ))}
            </optgroup>
          </select>
          <input type="search" name="q" defaultValue={q} placeholder="Search description or supplier" className="field !w-56 !py-2 text-sm" aria-label="Search" />
          <button type="submit" className="btn-dark !px-4 !py-2.5">
            Filter
          </button>
          {(type || category || q) && (
            <Link href={qs({ type: undefined, category: undefined, q: undefined })} className="px-2 py-2 text-xs text-ink-soft hover:text-ink">
              Clear
            </Link>
          )}
          <a href={`/api/admin/finance/export?month=${month}`} className="ml-auto text-xs text-gold hover:underline">
            Download {monthLabel(month, true)} spreadsheet ↓
          </a>
        </form>

        {entries.length === 0 ? (
          <Empty>
            {type || category || q ? "Nothing matches these filters." : `No records for ${monthLabel(month)} yet. Add the first one above.`}
          </Empty>
        ) : (
          <ul className="divide-y divide-parchment/70">
            {entries.map((e) => {
              const income = e.type === "INCOME";
              return (
                <li key={e.id} className={`flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:gap-4 ${e.id === editId ? "bg-gold/[0.05]" : ""}`}>
                  <div className="w-14 shrink-0 text-xs text-ink-soft">{shortDay(e.date)}</div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium">{e.description}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
                      <Link href={qs({ category: e.category })} className="hover:underline">
                        {categoryLabel(e.type, e.category)}
                      </Link>
                      {e.vendor && <span>· {e.vendor}</span>}
                      <span>· {PAYMENT_METHODS[e.method as PaymentMethodKey] ?? e.method}</span>
                      {e.paidByPartner && <Pill tone="warn">Paid by {e.paidByPartner.name}</Pill>}
                      {e.recurring && <Pill>Repeats monthly</Pill>}
                      {e.recurringFromId && <Pill>Auto-added</Pill>}
                      {e.fileId && (
                        <a href={`/api/admin/finance/files/${e.fileId}`} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
                          📎 {fileName.get(e.fileId) ?? "Receipt"}
                        </a>
                      )}
                    </p>
                    {e.createdBy && <p className="mt-0.5 text-[11px] text-ink-soft/80">Added by {e.createdBy}</p>}
                  </div>
                  <div className="flex items-center justify-between gap-5 sm:justify-end">
                    <p className={`text-[15px] font-medium tabular-nums ${income ? "text-emerald-800" : ""}`}>
                      {income ? "+" : "−"} {formatPrice(e.amountCents)}
                    </p>
                    <div className="flex items-center gap-3">
                      <Link href={`${qs({ edit: e.id })}#entry-form`} className="text-xs uppercase tracking-wider text-gold-dark hover:underline">
                        Edit
                      </Link>
                      <DeleteButton
                        url={`/api/admin/finance/entries/${e.id}`}
                        confirmText={`Delete "${e.description}" (${formatPrice(e.amountCents)})? All partners will be told.`}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER_PAGE)} href={(p) => qs({ page: String(p) })} />
      </Panel>
    </div>
  );
}
