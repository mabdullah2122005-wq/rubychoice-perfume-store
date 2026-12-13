import type { Metadata } from "next";
import { connection } from "next/server";
import Storefront from "@/components/Storefront";

// Sign in / register / password reset: never indexed.
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  // Rendered per request under the strict nonce CSP (src/proxy.ts) — these
  // pages take passwords. Not behind the cover page: the owner has to be
  // able to sign in while the store is closed.
  await connection();
  return <Storefront gated={false}>{children}</Storefront>;
}
