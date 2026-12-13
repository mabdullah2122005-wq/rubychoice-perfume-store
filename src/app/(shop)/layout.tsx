import type { Metadata } from "next";
import Storefront from "@/components/Storefront";
import { getStorefrontSettings, storefrontClosed } from "@/lib/settings";

// The shop pages are pre-built and served from the CDN. Product, order,
// review and settings changes refresh them by tag ("catalog" / "settings",
// see src/lib/catalog-cache.ts and src/lib/settings.ts); this hourly
// refresh is only a backstop.
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  // While the store is closed every page here is a copy of the cover, so it
  // stays out of the index. The homepage overrides this to stay findable.
  return storefrontClosed(await getStorefrontSettings()) ? { robots: { index: false, follow: true } } : {};
}

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <Storefront gated>{children}</Storefront>;
}
