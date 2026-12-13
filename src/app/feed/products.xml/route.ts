import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { colorsFor, sizeLabel, sizesFor, soldOutSet, variantKey } from "@/lib/catalog";
import { getStorefrontSettings, storefrontClosed } from "@/lib/settings";

// Product feed for Google Merchant Center (free Shopping listings) in
// Google's RSS 2.0 format, which Meta Commerce Manager also accepts. Add the
// URL https://rubychoice.com/feed/products.xml as a scheduled feed there.
// One item per colour × size, grouped by product (item_group_id), as Google
// requires for clothing. Empty while the store is closed (the links would
// only show the cover page). Rebuilt at most hourly.
export const revalidate = 3600;

const GOOGLE_CATEGORY: Record<string, string> = {
  Bras: "Apparel & Accessories > Clothing > Underwear & Socks > Bras",
  Panties: "Apparel & Accessories > Clothing > Underwear & Socks > Underwear",
  "Bra & Panty Sets": "Apparel & Accessories > Clothing > Underwear & Socks > Lingerie",
  Nightwear: "Apparel & Accessories > Clothing > Sleepwear & Loungewear",
  Shapewear: "Apparel & Accessories > Clothing > Underwear & Socks > Shapewear",
  "Camisoles & Slips": "Apparel & Accessories > Clothing > Underwear & Socks > Lingerie",
};

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

// Kept out of the feed: these briefs show another brand's logo in their
// photos. Google/Meta reject logo look-alikes as counterfeit and can suspend
// the whole account, so they sell on the site only. Remove a slug to include it.
const FEED_EXCLUDE = new Set(["high-waist-seamless-brief", "seamless-mid-rise-brief"]);

const money = (cents: number) => `${(cents / 100).toFixed(2)} PKR`;
const abs = (path: string) => (path.startsWith("http") ? path : `${site.url}${path}`);

export async function GET() {
  const closed = storefrontClosed(await getStorefrontSettings());
  const products = closed
    ? []
    : await db.product.findMany({
        where: { published: true, slug: { notIn: [...FEED_EXCLUDE] } },
        orderBy: { createdAt: "desc" },
        include: { variants: { select: { size: true, color: true, stock: true } } },
      });

  const items: string[] = [];
  for (const p of products) {
    const colors = colorsFor(p);
    const sizes = sizesFor(p);
    const out = soldOutSet(p.soldOut);
    const stockByKey = new Map(p.variants.map((v) => [variantKey(v.size, v.color), v.stock]));
    const onSale = p.compareAtCents !== null && p.compareAtCents > p.priceCents;
    const description = (p.description || p.tagline).slice(0, 4900);
    const category = GOOGLE_CATEGORY[p.category];

    for (const c of colors) {
      const photos = [...new Set([c.image || p.image, ...c.images])].filter(Boolean);
      // sizesFor() gives ["One Size"] for products without sizes.
      for (const size of sizes) {
        const key = variantKey(size, c.name);
        const tracked = p.variants.length > 0;
        const inStock = tracked ? (stockByKey.get(key) ?? 0) > 0 : p.stock > 0 && !out.has(key);
        const label = sizeLabel(size);
        const id = [p.slug, c.name, size].filter(Boolean).join("-").toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 50);
        const title = [p.name, [c.name, label].filter(Boolean).join(", ")].filter(Boolean).join(" – ").slice(0, 150);
        const link = `${site.url}/product/${p.slug}${c.name ? `?color=${encodeURIComponent(c.name)}` : ""}`;
        items.push(
          [
            "<item>",
            `<g:id>${esc(id)}</g:id>`,
            `<g:item_group_id>${esc(p.slug)}</g:item_group_id>`,
            `<g:title>${esc(title)}</g:title>`,
            `<g:description>${esc(description)}</g:description>`,
            `<g:link>${esc(link)}</g:link>`,
            `<g:image_link>${esc(abs(photos[0]))}</g:image_link>`,
            ...photos.slice(1, 11).map((src) => `<g:additional_image_link>${esc(abs(src))}</g:additional_image_link>`),
            `<g:availability>${inStock ? "in_stock" : "out_of_stock"}</g:availability>`,
            `<g:price>${money(onSale ? p.compareAtCents! : p.priceCents)}</g:price>`,
            ...(onSale ? [`<g:sale_price>${money(p.priceCents)}</g:sale_price>`] : []),
            `<g:brand>${esc(site.name)}</g:brand>`,
            "<g:condition>new</g:condition>",
            "<g:identifier_exists>no</g:identifier_exists>",
            ...(category ? [`<g:google_product_category>${esc(category)}</g:google_product_category>`] : []),
            `<g:product_type>${esc([p.category, p.style].filter(Boolean).join(" > "))}</g:product_type>`,
            "<g:gender>female</g:gender>",
            "<g:age_group>adult</g:age_group>",
            ...(c.name ? [`<g:color>${esc(c.name)}</g:color>`] : []),
            ...(label ? [`<g:size>${esc(label)}</g:size>`] : []),
            "<g:shipping><g:country>PK</g:country>",
            `<g:price>${money(p.priceCents >= site.freeShippingThresholdCents ? 0 : site.shippingFlatCents)}</g:price></g:shipping>`,
            "</item>",
          ].join("")
        );
      }
    }
  }

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>` +
    `<title>${esc(site.name)}</title><link>${esc(site.url)}</link>` +
    `<description>${esc(`${site.name}: lingerie and nightwear delivered across Pakistan`)}</description>\n` +
    items.join("\n") +
    `\n</channel></rss>\n`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
