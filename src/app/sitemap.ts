import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { collections } from "@/lib/collections";
import { guides } from "@/lib/guides";
import { colorsFor } from "@/lib/catalog";
import { emptyCollectionSlugs } from "@/lib/catalog-cache";
import { getStorefrontSettings, storefrontClosed } from "@/lib/settings";

// Rebuilt at most hourly, and whenever the catalog or settings change
// (it reads the "catalog" / "settings" cached data).
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const settings = await getStorefrontSettings();
  // While the cover page is showing to humans, the real shop pages must not
  // be advertised to crawlers either — otherwise Google indexes pages users
  // can never reach, which looks like cloaking and hurts rankings.
  if (storefrontClosed(settings)) {
    return [{ url: site.url, changeFrequency: "weekly", priority: 1 }];
  }

  const empty = await emptyCollectionSlugs();
  const now = new Date();
  const page = (
    path: string,
    priority: number,
    changeFrequency: "daily" | "weekly" | "monthly" = "weekly"
  ): MetadataRoute.Sitemap[number] => ({
    url: `${site.url}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });

  const staticRoutes: MetadataRoute.Sitemap = [
    page("", 1, "daily"),
    page("/shop", 0.9, "daily"),
    // Collection landing pages (/shop/bras, /shop/padded-bras…) that have
    // products; empty ones are noindex until something is added.
    ...collections.filter((c) => !empty.includes(c.slug)).map((c) => ({
      ...page(`/shop/${c.slug}`, 0.85, "daily"),
      images: [`${site.url}${c.image}`],
    })),
    page("/size-guide", 0.8, "monthly"),
    page("/guides", 0.6, "weekly"),
    ...guides.map((g) => ({
      url: `${site.url}/guides/${g.slug}`,
      lastModified: new Date(g.updated),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    page("/about", 0.5, "monthly"),
    page("/faq", 0.6, "monthly"),
    page("/contact", 0.5, "monthly"),
    page("/track", 0.4, "monthly"),
    page("/shipping", 0.4, "monthly"),
    page("/returns", 0.4, "monthly"),
    page("/privacy", 0.2, "monthly"),
    page("/terms", 0.2, "monthly"),
  ];

  const products = await db.product.findMany({
    where: { published: true },
    select: { slug: true, updatedAt: true, image: true, colors: true, images: true },
  });

  return [
    ...staticRoutes,
    ...products.map((p) => {
      // Every colour's photos (Google Images), main photo first.
      const photos = colorsFor(p).flatMap((c) => [c.image, ...c.images]);
      return {
        url: `${site.url}/product/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
        images: [...new Set([p.image, ...photos])].filter(Boolean).slice(0, 20).map((src) => `${site.url}${src}`),
      };
    }),
  ];
}
