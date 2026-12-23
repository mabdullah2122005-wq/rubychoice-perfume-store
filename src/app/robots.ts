import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { getStorefrontSettings, storefrontClosed } from "@/lib/settings";

// Cached; a store-mode change expires it with the rest (tag "settings").
export const revalidate = 3600;

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getStorefrontSettings();
  // While the cover page is showing to visitors, the shop + product pages
  // must also be hidden from crawlers — otherwise Google indexes URLs users
  // can never reach (looks like cloaking, hurts rankings over time).
  const closed = storefrontClosed(settings);

  // /order/… = private order pages opened from emails and WhatsApp.
  const disallow = ["/admin", "/account", "/api", "/cart", "/checkout", "/order/"];
  if (closed) {
    disallow.push("/shop", "/product/");
  }

  return {
    rules: {
      userAgent: "*",
      // /api/media/ serves the photos uploaded in the admin: Google Images and
      // the product results need them (the longer rule wins over "/api").
      allow: ["/", "/api/media/"],
      disallow,
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
