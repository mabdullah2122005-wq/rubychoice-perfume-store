import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCollection } from "@/lib/collections";
import ShopView, { shopMetadata } from "@/components/ShopView";

type Props = {
  params: Promise<{ collection: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const collection = getCollection((await params).collection);
  if (!collection) return { title: "Not found", robots: { index: false } };
  return shopMetadata(collection, await searchParams);
}

// Landing page per collection, e.g. /shop/padded-bras — see lib/collections.ts.
export default async function CollectionPage({ params, searchParams }: Props) {
  const collection = getCollection((await params).collection);
  if (!collection) notFound();
  return <ShopView collection={collection} searchParams={await searchParams} />;
}
