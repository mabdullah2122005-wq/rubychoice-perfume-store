import type { Metadata } from "next";
import ShopView, { shopMetadata } from "@/components/ShopView";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return shopMetadata(undefined, await searchParams);
}

export default async function ShopPage({ searchParams }: Props) {
  return <ShopView searchParams={await searchParams} />;
}
