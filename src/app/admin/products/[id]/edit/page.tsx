import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { parseColors, parseStringList } from "@/lib/catalog";
import { site, type TagSlug } from "@/lib/site";
import ProductForm from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { requireArea } from "@/lib/staff";

export const metadata = { title: "Edit product" };

const tagSlugs = new Set<string>(site.tags.map((t) => t.slug));

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireArea("products");
  const { id } = await params;
  const product = await db.product.findUnique({ where: { id } });
  if (!product) notFound();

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
          soldOut: parseStringList(product.soldOut),
          priceCents: product.priceCents,
          compareAtCents: product.compareAtCents,
          stock: product.stock,
          image: product.image,
          featured: product.featured,
          published: product.published,
        }}
      />
    </div>
  );
}
