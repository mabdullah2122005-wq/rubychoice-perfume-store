import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { parseColors, parseStringList } from "@/lib/catalog";
import { site, type TagSlug } from "@/lib/site";
import ProductForm from "@/components/admin/ProductForm";

const tagSlugs = new Set<string>(site.tags.map((t) => t.slug));

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await db.product.findUnique({ where: { id } });
  if (!product) notFound();

  return (
    <div>
      <h2 className="mb-6 font-serif text-2xl">Edit — {product.name}</h2>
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
