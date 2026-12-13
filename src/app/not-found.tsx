import Link from "next/link";
import Storefront from "@/components/Storefront";

// Rendered inside the root layout only (no route-group layout), so it brings
// its own storefront frame. Behind the cover page like the rest of the shop.
export default function NotFound() {
  return (
    <Storefront gated>
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:py-28">
        <p className="text-xs uppercase tracking-[0.3em] text-gold-dark">404</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl">We couldn&apos;t find that page</h1>
        <p className="mt-4 text-ink-soft">
          The link may be old, or the piece may have sold out and been taken down. Have a look at what&apos;s in
          store now.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/shop" className="btn-primary">
            Shop all lingerie
          </Link>
          <Link href="/shop/bras" className="btn-outline">
            Bras
          </Link>
          <Link href="/shop/nightwear" className="btn-outline">
            Nightwear
          </Link>
        </div>
      </div>
    </Storefront>
  );
}
