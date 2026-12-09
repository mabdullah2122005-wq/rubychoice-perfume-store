import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { parseColors, parseStringList, variantKey } from "@/lib/catalog";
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
    db.productVariant.findMany({ where: { productId: id }, select: { size: true, color: true, stock: true } }),
  ]);
  if (!product) notFound();
  const canSeeCost = can(user, "finance");

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title={product.name}
        subtitle={`${product.stock} in stock · ${product.published ? "Live" : "Hidden"}`}
        actions={
          <a href={`/product/${product.slug}`} target="_blank" rel="noopener noreferrer" className="btn-outline !px-4 !py-2 !text-[10px]">
            View on store ↗
          </a>
        }
      />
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
