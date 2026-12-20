import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { collections, collectionsFor, pageFacts, pageFactsSelect } from "@/lib/collections";
import { guideImages, guides } from "@/lib/guides";
import { colorsFor } from "@/lib/catalog";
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

  const products = await db.product.findMany({
    where: { published: true },
    select: { slug: true, updatedAt: true, image: true, colors: true, images: true, ...pageFactsSelect },
    orderBy: { updatedAt: "desc" },
  });
  // Dates are only given where they are true (Google ignores them otherwise):
  // a shop page changed when one of its products last did.
  const shown = new Map<string, { updated: Date; images: string[] }>();
  for (const p of products) {
    for (const c of collectionsFor(pageFacts(p))) {
      const entry = shown.get(c.slug) ?? { updated: p.updatedAt, images: [] };
      if (p.image && entry.images.length < 5) entry.images.push(`${site.url}${p.image}`);
      shown.set(c.slug, entry);
    }
  }
  const newest = products[0]?.updatedAt;
  const page = (
    path: string,
    priority: number,
    changeFrequency: "daily" | "weekly" | "monthly" = "weekly"
  ): MetadataRoute.Sitemap[number] => ({
    url: `${site.url}${path}`,
    changeFrequency,
    priority,
  });

  const staticRoutes: MetadataRoute.Sitemap = [
    { ...page("", 1, "daily"), lastModified: newest },
    { ...page("/shop", 0.9, "daily"), lastModified: newest },
    // Collection landing pages (/shop/bras, /shop/padded-bras…) that have
    // products; empty ones are noindex until something is added.
    ...collections.flatMap((c) => {
      const entry = shown.get(c.slug);
      return entry ? [{ ...page(`/shop/${c.slug}`, 0.85, "daily"), lastModified: entry.updated, images: entry.images }] : [];
    }),
    page("/size-guide", 0.8, "monthly"),
    page("/guides", 0.6, "weekly"),
    ...guides.map((g) => ({
      url: `${site.url}/guides/${g.slug}`,
      lastModified: new Date(g.updated),
      changeFrequency: "monthly" as const,
      priority: 0.6,
      images: guideImages(g).map((src) => `${site.url}${src}`),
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
