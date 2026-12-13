import type { Metadata } from "next";
import { connection } from "next/server";
import Storefront from "@/components/Storefront";

// Account + checkout: personal pages, never indexed.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function SecureLayout({ children }: { children: React.ReactNode }) {
  // Always rendered per request: these pages run under the strict per-request
  // nonce CSP from src/proxy.ts, which only works on a fresh render.
  await connection();
  return <Storefront gated>{children}</Storefront>;
}
