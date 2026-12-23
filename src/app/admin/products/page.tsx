import Link from "@/components/admin/AdminLink";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import { param, type SearchParams } from "@/lib/admin-data";
import { PageHeader, Panel, Table, SearchForm, Empty, Pill, ProductThumb, StockMark } from "@/components/admin/ui";
import DeleteProductButton from "@/components/admin/DeleteProductButton";
import { hasSoldOut, stockGaps } from "@/lib/catalog";
import { requireArea } from "@/lib/staff";

export const metadata = { title: "Products" };

const VIEWS = [
  { key: "all", label: "All" },
  { key: "live", label: "Live" },
  { key: "hidden", label: "Hidden" },
  { key: "soldout", label: "Sold out" },
  { key: "featured", label: "Featured" },
  { key: "sale", label: "On sale" },
];

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireArea("products");
  const params = await searchParams;
  const view = param(params, "view") ?? "all";
  const q = param(params, "q");
  const category = param(params, "category");

  const where: Prisma.ProductWhereInput = {
    ...(view === "live" ? { published: true } : view === "hidden" ? { published: false } : view === "featured" ? { featured: true } : {}),
    ...(view === "sale" ? { compareAtCents: { not: null } } : {}),
    ...(category ? { category } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { style: { contains: q, mode: "insensitive" } },
            // "BR012" finds the product, "BR012-BLK-34B" finds it by one of its sizes.
            { sku: { startsWith: q.trim().toUpperCase() } },
            { variants: { some: { sku: { startsWith: q.trim().toUpperCase() } } } },
          ],
        }
      : {}),
  };

  const [found, every] = await Promise.all([
    db.product.findMany({ where, orderBy: [{ published: "desc" }, { createdAt: "desc" }] }),
    db.product.findMany({ select: { stock: true, image: true, colors: true, sizeOptions: true, soldOut: true } }),
  ]);
  // "Sold out" = nothing left at all, or at least one colour with no size left.
  // Sold-out colours live in a JSON column, so this is worked out here, not in SQL.
  const products = view === "soldout" ? found.filter(hasSoldOut) : found;
  const total = every.length;
  const soldOutCount = every.filter(hasSoldOut).length;
  const fullyOut = products.filter((p) => p.stock <= 0).length;

  const qs = (over: Record<string, string | undefined>) => {
    const s = new URLSearchParams();
    const merged = { view: view === "all" ? undefined : view, q, category, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) s.set(k, v);
    const str = s.toString();
    return `/admin/products${str ? `?${str}` : ""}`;
  };

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle={`${total} products · stock levels and quick restocks are in Inventory`}
        actions={
          <>
            <Link href="/admin/inventory" className="btn-outline !px-4 !py-2 !text-[10px]">
              Inventory
            </Link>
            <Link href="/admin/products/new" className="btn-dark !px-4 !py-2 !text-[10px]">
              + Add product
            </Link>
          </>
        }
      />

      <Panel bodyClassName="">
        <div className="flex gap-1 overflow-x-auto border-b border-parchment px-3 pt-3">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              href={qs({ view: v.key === "all" ? undefined : v.key })}
              className={`whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1.5 text-[13px] transition ${
                view === v.key ? "border-ink font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink"
              }`}
            >
              {v.label}
              {v.key === "soldout" && soldOutCount > 0 && (
                <span className="ml-1.5 rounded-full bg-wine px-1.5 py-px text-[10px] font-semibold tabular-nums text-cream">{soldOutCount}</span>
              )}
            </Link>
          ))}
        </div>
        <div className="flex flex-col gap-3 border-b border-parchment px-5 py-3 lg:flex-row lg:items-center">
          <SearchForm action="/admin/products" q={q} placeholder="Name, SKU, slug or style" hidden={{ view: view === "all" ? undefined : view, category }} />
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[undefined, ...site.categories].map((c) => (
              <Link
                key={c ?? "any"}
                href={qs({ category: c })}
                className={`rounded-full border px-2.5 py-1 ${
                  category === c ? "border-ink bg-ink text-cream" : "border-parchment text-ink-soft hover:border-ink/40"
                }`}
              >
                {c ?? "All categories"}
              </Link>
            ))}
          </div>
        </div>

        {view === "soldout" && products.length > 0 && (
          <p className="border-b border-parchment px-5 py-2.5 text-xs text-ink-soft">
            {fullyOut} completely sold out · {products.length - fullyOut} with some colours sold out
          </p>
        )}

        {products.length === 0 ? (
          <Empty>
            {total === 0 ? (
              <>
                No products yet.{" "}
                <Link href="/admin/products/new" className="text-gold-dark underline-offset-2 hover:underline">
                  Add your first product
                </Link>
              </>
            ) : (
              "No products match."
            )}
          </Empty>
        ) : (
          <Table head={["Product", "Category", "Price", "Stock", "Status", ""]}>
            {products.map((p) => (
              <tr key={p.id} className={p.stock <= 0 ? "bg-wine/[0.04] hover:bg-wine/[0.07]" : "hover:bg-cream/60"}>
                <td>
                  <div className="flex items-center gap-3">
                    <ProductThumb src={p.image} />
                    <div className="min-w-0">
                      <Link href={`/admin/products/${p.id}/edit`} className="block max-w-[260px] truncate font-medium hover:underline">
                        {p.name}
                      </Link>
                      <p className="text-xs text-ink-soft">
                        {p.sku && <span className="mr-2 font-mono text-ink">{p.sku}</span>}/{p.slug}
                      </p>
                    </div>
                  </div>
                </td>
                <td>
                  {p.category || <span className="text-ink-soft">—</span>}
                  {p.style && <span className="block text-xs text-ink-soft">{p.style}</span>}
                </td>
                <td className="whitespace-nowrap tabular-nums">
                  {formatPrice(p.priceCents)}
                  {p.compareAtCents && <span className="block text-xs text-ink-soft line-through">{formatPrice(p.compareAtCents)}</span>}
                </td>
                <td>
                  <StockMark stock={p.stock} gaps={stockGaps(p)} />
                </td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    <Pill tone={p.published ? "good" : "neutral"}>{p.published ? "Live" : "Hidden"}</Pill>
                    {p.featured && <Pill tone="warn">Featured</Pill>}
                  </div>
                </td>
                <td className="whitespace-nowrap text-right">
                  <div className="flex justify-end gap-4">
                    <Link href={`/admin/products/${p.id}/edit`} className="text-xs uppercase tracking-wider text-gold-dark hover:underline">
                      Edit
                    </Link>
                    <DeleteProductButton productId={p.id} name={p.name} />
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  );
}
