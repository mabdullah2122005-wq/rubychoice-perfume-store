import type { Metadata } from "next";
import ShopView, { shopMetadata } from "@/components/ShopView";

// Pre-built; filters/search in the URL are applied in the browser (ShopResults).
export async function generateMetadata(): Promise<Metadata> {
  return shopMetadata(undefined);
}

export default function ShopPage() {
  return <ShopView />;
}
