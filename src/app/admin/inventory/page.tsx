import Link from "@/components/admin/AdminLink";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { param, unitsSoldSince, waitingByProduct, type SearchParams } from "@/lib/admin-data";
import { PageHeader, Panel, Table, SearchForm, Empty, Pill, Stat, ProductThumb, StockMark } from "@/components/admin/ui";
import StockEditor from "@/components/admin/StockEditor";
import { hasSoldOut, stockGaps } from "@/lib/catalog";
import { requireArea } from "@/lib/staff";

export const metadata = { title: "Inventory" };

const LOW = 5;
const VIEWS = [
  { key: "all", label: "All live" },
  { key: "low", label: `Low (≤${LOW})` },
  { key: "out", label: "Out of stock" },
  { key: "waiting", label: "Customers waiting" },
  { key: "draft", label: "Hidden / draft" },
];

export default async function AdminInventoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireArea("products");
  const params = await searchParams;
  const view = param(params, "view") ?? "all";
  const q = param(params, "q");

  const since = new Date();
  since.setDate(since.getDate() - 30);

  const where: Prisma.ProductWhereInput = {
    published: view !== "draft",
    ...(view === "low" ? { stock: { lte: LOW } } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { category: { contains: q, mode: "insensitive" } },
            { sku: { startsWith: q.trim().toUpperCase() } },
            { variants: { some: { sku: { startsWith: q.trim().toUpperCase() } } } },
          ],
        }
      : {}),
  };

  const [products, sold, waiting, totals] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: [{ stock: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        sku: true,
        image: true,
        category: true,
        stock: true,
        priceCents: true,
        published: true,
        soldOut: true,
        colors: true,
        sizeOptions: true,
        _count: { select: { variants: true } },
      },
    }),
    unitsSoldSince(since),
    waitingByProduct(),
    db.product.aggregate({ where: { published: true }, _sum: { stock: true }, _count: true }),
  ]);
  const live = await db.product.findMany({ where: { published: true }, select: { stock: true, priceCents: true } });
  const stockValue = live.reduce((s, p) => s + Math.max(p.stock, 0) * p.priceCents, 0);
  const lowCount = live.filter((p) => p.stock > 0 && p.stock <= LOW).length;
  const outCount = live.filter((p) => p.stock <= 0).length;
  const waitingTotal = [...waiting.values()].reduce((s, n) => s + n, 0);

  // "Out of stock" also lists products where a whole colour has run out.
  const rows =
    view === "waiting" ? products.filter((p) => (waiting.get(p.id) ?? 0) > 0) : view === "out" ? products.filter(hasSoldOut) : products;

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle="Stock on hand, how fast it sells, and who's waiting for a restock. Saving a restock from 0 emails waiting customers automatically."
        actions={
          <a href="/api/admin/export/inventory" className="btn-outline !px-4 !py-2 !text-[10px]">
            Export CSV
          </a>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Units in stock" value={(totals._sum.stock ?? 0).toLocaleString("en-PK")} hint={`${totals._count} live products`} />
        <Stat label="Stock value" value={formatPrice(stockValue)} hint="At selling price" />
        <Stat label="Low / out" value={`${lowCount} / ${outCount}`} hint="Restock soon" tone={outCount > 0 ? "alert" : undefined} href="/admin/inventory?view=low" />
        <Stat label="Waiting for restock" value={String(waitingTotal)} hint="Back-in-stock requests" href="/admin/inventory?view=waiting" />
      </div>

      <Panel bodyClassName="">
        <div className="flex gap-1 overflow-x-auto border-b border-parchment px-3 pt-3">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              href={v.key === "all" ? "/admin/inventory" : `/admin/inventory?view=${v.key}`}
              className={`whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1.5 text-[13px] transition ${
                view === v.key ? "border-ink font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink"
              }`}
            >
              {v.label}
            </Link>
          ))}
        </div>
        <div className="border-b border-parchment px-5 py-3">
          <SearchForm action="/admin/inventory" q={q} placeholder="Product, SKU, slug or category" hidden={{ view: view === "all" ? undefined : view }} />
        </div>

        {rows.length === 0 ? (
          <Empty>{view === "all" && !q ? "No live products yet." : "Nothing here. Every product is fine in this view."}</Empty>
        ) : (
          <Table head={["Product", "Price", "Sold 30d", "Days left", "Waiting", "In stock"]}>
            {rows.map((p) => {
              const s30 = sold.get(p.id) ?? 0;
              const perDay = s30 / 30;
              const days = p.stock <= 0 ? 0 : perDay > 0 ? Math.round(p.stock / perDay) : null;
              const wait = waiting.get(p.id) ?? 0;
              return (
                <tr key={p.id} className={p.stock <= 0 ? "bg-wine/[0.04] hover:bg-wine/[0.07]" : "hover:bg-cream/60"}>
                  <td>
                    <div className="flex items-center gap-3">
                      <ProductThumb src={p.image} />
                      <div className="min-w-0">
                        <Link href={`/admin/products/${p.id}/edit`} className="block max-w-[240px] truncate font-medium hover:underline">
                          {p.name}
                        </Link>
                        <p className="text-xs text-ink-soft">
                          {p.sku && <span className="mr-2 font-mono text-ink">{p.sku}</span>}
                          {p.category || "—"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap tabular-nums">{formatPrice(p.priceCents)}</td>
                  <td className="tabular-nums">{s30}</td>
                  <td>
                    {p.stock <= 0 ? (
                      <span className="text-ink-soft">—</span>
                    ) : days === null ? (
                      <span className="text-ink-soft">—</span>
                    ) : (
                      <Pill tone={days <= 7 ? "bad" : days <= 21 ? "warn" : "good"}>{days > 365 ? "365+" : days} days</Pill>
                    )}
                  </td>
                  <td className="tabular-nums">{wait > 0 ? <strong className="text-wine">{wait}</strong> : <span className="text-ink-soft">0</span>}</td>
                  <td>
                    {p._count.variants > 0 ? (
                      // Stock per size: changed on the product page.
                      <div>
                        <StockMark stock={p.stock} gaps={stockGaps(p)}>
                          <span className="tabular-nums font-medium">{p.stock}</span>
                        </StockMark>
                        <Link href={`/admin/products/${p.id}/edit#stock`} className="block text-xs text-ink-soft hover:text-ink hover:underline">
                          {p.stock <= 0 ? "Restock by size →" : "Edit by size →"}
                        </Link>
                      </div>
                    ) : (
                      <StockEditor key={`${p.id}-${p.stock}`} productId={p.id} stock={p.stock} />
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Panel>
      <p className="mt-3 text-xs text-ink-soft">
        Days left = stock ÷ average daily sales over the last 30 days. In stock = all sizes and colours together. Orders
        take stock off automatically and cancelled orders put it back; change the number per size on each product&rsquo;s
        page. Older products without per-size stock can still be set here as one total.
      </p>
    </div>
  );
}
