import type { Metadata } from "next";

// The cart page is a client component, so its metadata lives here.
// A shopper's bag is private and has no search value.
export const metadata: Metadata = {
  title: "Your bag",
  robots: { index: false, follow: true },
};

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return children;
}
