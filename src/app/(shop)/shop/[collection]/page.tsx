import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { collections, getCollection } from "@/lib/collections";
import ShopView, { shopMetadata } from "@/components/ShopView";

type Props = { params: Promise<{ collection: string }> };

// Landing page per collection, e.g. /shop/padded-bras — see lib/collections.ts.
// All of them are pre-built; filters in the URL are applied in the browser.
// Don't set dynamicParams = false: Next then answers 404 when it rebuilds a
// page after revalidateTag. Unknown slugs still 404 through notFound().
export function generateStaticParams() {
  return collections.map((c) => ({ collection: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = getCollection((await params).collection);
  if (!collection) return { title: "Not found", robots: { index: false } };
  return shopMetadata(collection);
}

export default async function CollectionPage({ params }: Props) {
  const collection = getCollection((await params).collection);
  if (!collection) notFound();
  return <ShopView collection={collection} />;
}
