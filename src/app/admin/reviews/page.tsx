import Link from "@/components/admin/AdminLink";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { param, pageParam, type SearchParams } from "@/lib/admin-data";
import { PageHeader, Panel, Stat, Empty, Pagination, SearchForm } from "@/components/admin/ui";
import DeleteButton from "@/components/admin/DeleteButton";
import { requireArea } from "@/lib/staff";

export const metadata = { title: "Reviews" };

const PER_PAGE = 30;
const FILTERS = [
  { key: "all", label: "All" },
  { key: "low", label: "1–3 stars" },
  { key: "5", label: "5 stars" },
];

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireArea("reviews");
  const params = await searchParams;
  const filter = param(params, "rating") ?? "all";
  const q = param(params, "q");
  const page = pageParam(params);

  const where: Prisma.ReviewWhereInput = {
    ...(filter === "low" ? { rating: { lte: 3 } } : filter === "5" ? { rating: 5 } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { body: { contains: q, mode: "insensitive" } },
            { authorName: { contains: q, mode: "insensitive" } },
            { product: { name: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [reviews, total, stats, byRating] = await Promise.all([
    db.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: { product: { select: { id: true, name: true, slug: true } }, user: { select: { email: true } } },
    }),
    db.review.count({ where }),
    db.review.aggregate({ _avg: { rating: true }, _count: true }),
    db.review.groupBy({ by: ["rating"], _count: true }),
  ]);
  const count = (r: number) => byRating.find((g) => g.rating === r)?._count ?? 0;
  const lowCount = count(1) + count(2) + count(3);

  const qs = (over: Record<string, string | undefined>) => {
    const s = new URLSearchParams();
    const merged = { rating: filter === "all" ? undefined : filter, q, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) s.set(k, v);
    const str = s.toString();
    return `/admin/reviews${str ? `?${str}` : ""}`;
  };

  return (
    <div>
      <PageHeader title="Reviews" subtitle="What customers say on product pages. Remove spam or abuse; reply to unhappy customers quickly." />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Average rating" value={stats._count ? `${(stats._avg.rating ?? 0).toFixed(1)} ★` : "—"} hint={`${stats._count} reviews`} />
        <Stat label="5-star" value={stats._count ? `${Math.round((count(5) / stats._count) * 100)}%` : "—"} hint={`${count(5)} reviews`} />
        <Stat label="4-star" value={String(count(4))} />
        <Stat label="1–3 stars" value={String(lowCount)} hint="Worth a follow-up" tone={lowCount > 0 ? "alert" : undefined} href="/admin/reviews?rating=low" />
      </div>

      <Panel bodyClassName="">
        <div className="flex gap-1 overflow-x-auto border-b border-parchment px-3 pt-3">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={qs({ rating: f.key === "all" ? undefined : f.key, page: undefined })}
              className={`whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1.5 text-[13px] transition ${
                filter === f.key ? "border-ink font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink"
              }`}
            >
              {f.label}
            </Link>
          ))}
        </div>
        <div className="border-b border-parchment px-5 py-3">
          <SearchForm action="/admin/reviews" q={q} placeholder="Product, name or words in the review" hidden={{ rating: filter === "all" ? undefined : filter }} />
        </div>

        {reviews.length === 0 ? (
          <Empty>{stats._count === 0 ? "No reviews yet. They appear here as customers leave them." : "No reviews match."}</Empty>
        ) : (
          <ul className="divide-y divide-parchment/70">
            {reviews.map((r) => (
              <li key={r.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm">
                      <span className={r.rating <= 3 ? "text-wine" : "text-gold"} aria-label={`${r.rating} out of 5 stars`}>
                        {"★".repeat(r.rating)}
                        <span className="text-parchment">{"★".repeat(5 - r.rating)}</span>
                      </span>{" "}
                      <strong className="font-medium">{r.title}</strong>
                    </p>
                    <p className="mt-1 text-xs text-ink-soft">
                      {r.authorName}
                      {r.user?.email ? ` · ${r.user.email}` : " · guest"} · {formatDate(r.createdAt)} · on{" "}
                      <Link href={`/product/${r.product.slug}`} target="_blank" className="underline hover:text-ink">
                        {r.product.name}
                      </Link>
                    </p>
                  </div>
                  <DeleteButton url={`/api/admin/reviews/${r.id}`} confirmText={`Delete the review “${r.title}” by ${r.authorName}?`} />
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/90">{r.body}</p>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} pages={Math.ceil(total / PER_PAGE)} href={(p) => qs({ page: String(p) })} />
      </Panel>
    </div>
  );
}
