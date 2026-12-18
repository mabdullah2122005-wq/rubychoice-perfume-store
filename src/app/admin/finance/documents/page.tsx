import Link from "@/components/admin/AdminLink";
import { db } from "@/lib/db";
import { param, type SearchParams } from "@/lib/admin-data";
import { requireArea } from "@/lib/staff";
import { DOCUMENT_KINDS, dayKeyOf, type DocumentKind } from "@/lib/finance-shared";
import { PageHeader, Panel, Empty } from "@/components/admin/ui";
import DeleteButton from "@/components/admin/DeleteButton";
import DocumentForm from "@/components/admin/finance/DocumentForm";

export const metadata = { title: "Documents" };

const fullDay = (d: Date) => new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }).format(d);
const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireArea("finance");
  const kindParam = param(await searchParams, "kind");
  const kind = kindParam && kindParam in DOCUMENT_KINDS ? (kindParam as DocumentKind) : undefined;
  const [docs, counts, receipts] = await Promise.all([
    db.businessDocument.findMany({ where: kind ? { kind } : {}, orderBy: [{ date: "desc" }, { createdAt: "desc" }], take: 200 }),
    db.businessDocument.groupBy({ by: ["kind"], _count: true }),
    db.financeEntry.count({ where: { fileId: { not: null } } }),
  ]);
  const files = await db.storedFile.findMany({
    where: { id: { in: docs.map((d) => d.fileId).filter((x): x is string => Boolean(x)) } },
    select: { id: true, name: true, size: true, mime: true },
  });
  const fileOf = new Map(files.map((f) => [f.id, f]));
  const total = counts.reduce((s, c) => s + c._count, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/admin/finance", label: "Finance" }}
        title="Documents"
        subtitle="One safe place for the business papers: partnership agreement, supplier invoices, bank statements, licences, tax papers."
      />

      <DocumentForm today={dayKeyOf(new Date())} />

      <Panel bodyClassName="">
        <div className="flex flex-wrap gap-1.5 border-b border-parchment px-5 py-3 text-xs">
          <Link href="/admin/finance/documents" className={`rounded-full border px-3 py-1 ${!kind ? "border-ink bg-ink text-cream" : "border-parchment hover:border-ink/40"}`}>
            All ({total})
          </Link>
          {Object.entries(DOCUMENT_KINDS).map(([k, label]) => {
            const n = counts.find((c) => c.kind === k)?._count ?? 0;
            if (!n && kind !== k) return null;
            return (
              <Link
                key={k}
                href={`/admin/finance/documents?kind=${k}`}
                className={`rounded-full border px-3 py-1 ${kind === k ? "border-ink bg-ink text-cream" : "border-parchment hover:border-ink/40"}`}
              >
                {label} ({n})
              </Link>
            );
          })}
        </div>
        {docs.length === 0 ? (
          <Empty>No documents yet. Start with the partnership agreement.</Empty>
        ) : (
          <ul className="divide-y divide-parchment/70">
            {docs.map((d) => {
              const f = d.fileId ? fileOf.get(d.fileId) : null;
              return (
                <li key={d.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-cream-dark text-[10px] font-medium uppercase text-ink-soft">
                    {f ? (f.mime === "application/pdf" ? "PDF" : "IMG") : "LINK"}
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium">{d.title}</p>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      {DOCUMENT_KINDS[d.kind as DocumentKind] ?? d.kind} · {fullDay(d.date)}
                      {d.createdBy && ` · added by ${d.createdBy}`}
                    </p>
                    {d.notes && <p className="mt-1 text-xs">{d.notes}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    {f && (
                      <>
                        <a href={`/api/admin/finance/files/${f.id}`} target="_blank" rel="noopener noreferrer" className="uppercase tracking-wider text-gold-dark hover:underline">
                          View
                        </a>
                        <a href={`/api/admin/finance/files/${f.id}?download=1`} className="uppercase tracking-wider text-gold-dark hover:underline">
                          Download <span className="normal-case tracking-normal text-ink-soft">({kb(f.size)})</span>
                        </a>
                      </>
                    )}
                    {d.link && (
                      <a href={d.link} target="_blank" rel="noopener noreferrer nofollow" className="uppercase tracking-wider text-gold-dark hover:underline">
                        Open link ↗
                      </a>
                    )}
                    <DeleteButton url={`/api/admin/finance/documents/${d.id}`} confirmText={`Delete "${d.title}"? All partners will be told.`} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      {receipts > 0 && (
        <p className="px-1 text-[11px] text-ink-soft">
          Plus {receipts} receipt{receipts === 1 ? "" : "s"} attached to expenses (see{" "}
          <Link href="/admin/finance/expenses" className="underline">
            Expenses &amp; income
          </Link>
          ).
        </p>
      )}
    </div>
  );
}
