import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { getStoreSettings, storefrontClosed } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getStoreSettings();
  // While the cover page is showing to visitors, the shop + product pages
  // must also be hidden from crawlers — otherwise Google indexes URLs users
  // can never reach (looks like cloaking, hurts rankings over time).
  const closed = storefrontClosed(settings);

  const disallow = ["/admin", "/account", "/api", "/cart", "/checkout"];
  if (closed) {
    disallow.push("/shop", "/product/");
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow,
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
