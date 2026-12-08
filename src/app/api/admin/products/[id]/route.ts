import { NextRequest, NextResponse, after } from "next/server";
import { revalidateTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { productSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { dispatchBackInStock } from "@/lib/email";
import { actorOf, recordActivity } from "@/lib/activity";
import { formatPrice } from "@/lib/format";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const admin = await staffFor("products");
    if (!admin) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const body = await readJson(request);
    const parsed = productSchema.partial().safeParse(body);
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const target = await db.product.findUnique({
      where: { id },
      select: { id: true, stock: true, name: true, priceCents: true, compareAtCents: true, published: true },
    });
    if (!target) return jsonError("Product not found.", 404);

    if (parsed.data.slug) {
      const clash = await db.product.findUnique({
        where: { slug: parsed.data.slug },
        select: { id: true },
      });
      if (clash && clash.id !== id) {
        return jsonError("A product with this slug already exists.", 409);
      }
    }

    const { tags, sizeOptions, colors, ...rest } = parsed.data;
    const product = await db.product.update({
      where: { id },
      data: {
        ...rest,
        ...(tags !== undefined ? { tags: tags as Prisma.InputJsonValue } : {}),
        ...(sizeOptions !== undefined ? { sizeOptions: sizeOptions as Prisma.InputJsonValue } : {}),
        ...(colors !== undefined ? { colors: colors as Prisma.InputJsonValue } : {}),
      },
    });

    // Restocked from zero → email everyone who asked to be notified.
    if (target.stock <= 0 && product.stock > 0) {
      after(() => dispatchBackInStock(product.id));
    }

    // Tell the partners: price and visibility changes by email, the rest in the feed.
    const changes = [
      target.priceCents !== product.priceCents && `Price ${formatPrice(target.priceCents)} → ${formatPrice(product.priceCents)}`,
      target.compareAtCents !== product.compareAtCents &&
        (product.compareAtCents ? `Sale "was" price set to ${formatPrice(product.compareAtCents)}` : "Sale \"was\" price removed"),
      target.published !== product.published && (product.published ? "Now visible in the shop" : "Hidden from the shop"),
      target.stock !== product.stock && `Stock ${target.stock} → ${product.stock}`,
      target.name !== product.name && `Renamed from ${target.name}`,
    ].filter((c): c is string => Boolean(c));
    const important = target.priceCents !== product.priceCents || target.compareAtCents !== product.compareAtCents || target.published !== product.published;
    after(() =>
      recordActivity({
        area: "products",
        kind: important ? "PRODUCT_PRICE" : "PRODUCT_EDIT",
        notify: "store",
        quiet: !important,
        title: important ? `${product.name}: ${changes[0]}` : `Product edited: ${product.name}`,
        body: changes.join("\n"),
        href: `/admin/products/${product.id}/edit`,
        actor: actorOf(admin),
      })
    );

    revalidateTag("catalog", "max");
    return NextResponse.json({ product });
  } catch (error) {
    console.error("product update failed:", error);
    return jsonError("Could not update product.", 500);
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const admin = await staffFor("products");
    if (!admin) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const target = await db.product.findUnique({ where: { id }, select: { id: true, name: true } });
    if (!target) return jsonError("Product not found.", 404);

    // Order items keep their snapshot (productId becomes null via SetNull).
    await db.product.delete({ where: { id } });
    after(() =>
      recordActivity({
        area: "products",
        kind: "PRODUCT_DELETE",
        notify: "store",
        title: `Product deleted: ${target.name}`,
        href: "/admin/products",
        actor: actorOf(admin),
      })
    );
    revalidateTag("catalog", "max");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("product delete failed:", error);
    return jsonError("Could not delete product.", 500);
  }
}
