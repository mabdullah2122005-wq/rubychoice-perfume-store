import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { parseColors, parseStringList, variantKey, variantLabel } from "@/lib/catalog";
import { site, type TagSlug } from "@/lib/site";
import ProductForm from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { can, requireArea } from "@/lib/staff";

export const metadata = { title: "Edit product" };

const tagSlugs = new Set<string>(site.tags.map((t) => t.slug));

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireArea("products");
  const { id } = await params;
  const [product, variants] = await Promise.all([
    db.product.findUnique({ where: { id } }),
    db.productVariant.findMany({
      where: { productId: id },
      select: { size: true, color: true, stock: true, sku: true },
      orderBy: [{ color: "asc" }, { size: "asc" }],
    }),
  ]);
  if (!product) notFound();
  const canSeeCost = can(user, "finance");

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title={product.name}
        subtitle={`${product.sku ? `SKU ${product.sku} · ` : ""}${product.stock} in stock · ${product.published ? "Live" : "Hidden"}`}
        actions={
          <a href={`/product/${product.slug}`} target="_blank" rel="noopener noreferrer" className="btn-outline !px-4 !py-2 !text-[10px]">
            View on store ↗
          </a>
        }
      />
      {variants.some((v) => v.sku) && (
        <details className="mb-5 rounded-lg border border-parchment bg-surface px-4 py-2.5 text-sm">
          <summary className="cursor-pointer text-xs uppercase tracking-wider text-ink-soft">
            SKU of each size and colour ({variants.length})
          </summary>
          <ul className="mt-3 grid gap-x-6 gap-y-1 pb-1 sm:grid-cols-2 lg:grid-cols-3">
            {variants.map((v) => (
              <li key={`${v.color}|${v.size}`} className="flex justify-between gap-3">
                <span className="font-mono text-xs">{v.sku ?? "—"}</span>
                <span className="text-xs text-ink-soft">
                  {variantLabel(v.color, v.size) || "One size"} · {v.stock} left
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-soft">Codes are given once and never change, so they stay safe to print on labels.</p>
        </details>
      )}
      <ProductForm
        productId={product.id}
        canSeeCost={canSeeCost}
        initial={{
          slug: product.slug,
          name: product.name,
          tagline: product.tagline,
          description: product.description,
          category: (site.categories as readonly string[]).includes(product.category)
            ? product.category
            : site.categories[0],
          style: product.style,
          fabric: product.fabric,
          features: product.features,
          care: product.care,
          tags: parseStringList(product.tags).filter((t): t is TagSlug => tagSlugs.has(t)),
          sizeOptions: parseStringList(product.sizeOptions),
          colors: parseColors(product.colors),
          images: parseStringList(product.images).filter((s) => s.startsWith("/")),
          image: product.image,
          priceCents: product.priceCents,
          compareAtCents: product.compareAtCents,
          costCents: canSeeCost ? product.costCents : null,
          featured: product.featured,
          published: product.published,
          // Older products have no per-size rows yet: the form asks for them.
          variantStock: variants.length ? Object.fromEntries(variants.map((v) => [variantKey(v.size, v.color), v.stock])) : null,
          stock: product.stock,
        }}
      />
    </div>
  );
}
