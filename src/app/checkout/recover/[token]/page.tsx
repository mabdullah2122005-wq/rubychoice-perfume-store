import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { draftItems } from "@/lib/checkout-drafts";
import { imageFor } from "@/lib/catalog";
import type { CartItem } from "@/components/CartProvider";
import RestoreCart from "@/components/RestoreCart";

// Landing page of a cart-reminder link (WhatsApp / email from the shop):
// restores the saved cart at today's prices and stock, then opens checkout.
export const metadata: Metadata = { title: "Your saved cart", robots: { index: false, follow: false } };

export default async function RecoverCartPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const draft = /^[A-Za-z0-9_-]{16,64}$/.test(token)
    ? await db.checkoutDraft.findUnique({ where: { token }, select: { items: true, recoveredAt: true } })
    : null;

  let items: CartItem[] = [];
  if (draft && !draft.recoveredAt) {
    const saved = draftItems(draft.items);
    const products = await db.product.findMany({
      where: { id: { in: saved.map((i) => i.productId) }, published: true, stock: { gt: 0 } },
      select: { id: true, slug: true, name: true, priceCents: true, stock: true, image: true, colors: true },
    });
    const byId = new Map(products.map((p) => [p.id, p]));
    items = saved.flatMap((i) => {
      const p = byId.get(i.productId);
      if (!p) return [];
      return [{ id: p.id, slug: p.slug, name: p.name, priceCents: p.priceCents, image: imageFor(p, i.color), size: i.size, color: i.color, quantity: Math.min(i.quantity, p.stock) }];
    });
  }

  if (draft?.recoveredAt || items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-serif text-4xl">{draft?.recoveredAt ? "This order is already placed" : "This cart link has expired"}</h1>
        <p className="mt-3 text-ink-soft">
          {draft?.recoveredAt
            ? "Thank you! You'll find it in your confirmation email."
            : "The items may have sold out or the link is too old. Have a look at what's new."}
        </p>
        <Link href="/shop" className="btn-primary mt-8">
          Continue shopping
        </Link>
      </div>
    );
  }

  return <RestoreCart token={token} items={items} />;
}
