import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkoutDraftSchema } from "@/lib/validation";
import { csrfGuard, getClientIp, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { isValidVariant, imageFor, variantLabel } from "@/lib/catalog";
import type { DraftItem } from "@/lib/checkout-drafts";

// Checkout autosave for abandoned-checkout recovery. Called (debounced) by
// the checkout form once the shopper has typed an email or phone. Prices and
// names come from the database; the client only sends ids and variants.
// Always answers { ok: true } for valid input so it reveals nothing.
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    if (!rateLimit(`draft:${getClientIp(request)}`, 60, 60 * 60 * 1000)) {
      return jsonError("Too many requests.", 429);
    }

    const parsed = checkoutDraftSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const { token, items } = parsed.data;
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(parsed.data.email ?? "") ? parsed.data.email! : "";
    const phone = (parsed.data.phone ?? "").replace(/\D/g, "").length >= 10 ? parsed.data.phone! : "";
    if (!email && !phone) return NextResponse.json({ ok: true });

    const existing = await db.checkoutDraft.findUnique({ where: { token }, select: { recoveredAt: true } });
    if (existing?.recoveredAt) return NextResponse.json({ ok: true }); // already became an order

    const ids = [...new Set(items.map((i) => i.id))];
    const products = await db.product.findMany({
      where: { id: { in: ids }, published: true },
      select: { id: true, slug: true, name: true, priceCents: true, stock: true, image: true, colors: true, sizeOptions: true },
    });
    const byId = new Map(products.map((p) => [p.id, p]));
    const lines: DraftItem[] = [];
    for (const item of items) {
      const p = byId.get(item.id);
      if (!p || !isValidVariant(p, item.size, item.color)) continue;
      const variant = variantLabel(item.color, item.size);
      lines.push({
        productId: p.id,
        slug: p.slug,
        name: variant ? `${p.name} (${variant})` : p.name,
        image: imageFor(p, item.color),
        size: item.size,
        color: item.color,
        quantity: Math.min(10, item.quantity),
        priceCents: p.priceCents,
      });
    }
    if (lines.length === 0) return NextResponse.json({ ok: true });
    const subtotalCents = lines.reduce((s, l) => s + l.priceCents * l.quantity, 0);

    const data = { email, phone, name: parsed.data.name ?? "", city: parsed.data.city ?? "", items: lines, subtotalCents };
    await db.checkoutDraft.upsert({ where: { token }, update: data, create: { token, ...data } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("checkout draft save failed:", error);
    return jsonError("Could not save.", 500);
  }
}
