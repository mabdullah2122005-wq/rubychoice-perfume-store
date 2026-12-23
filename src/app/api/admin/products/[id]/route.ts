import { NextRequest, NextResponse, after } from "next/server";
import { revalidateTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { can, staffFor } from "@/lib/staff";
import { saveVariantStock, tracksVariants } from "@/lib/inventory";
import { assignSkus } from "@/lib/sku";
import { productSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { dispatchBackInStock } from "@/lib/email";
import { actorOf, recordActivity } from "@/lib/activity";
import { formatPrice } from "@/lib/format";
import { cleanSoldOut, discountPercent, parseColors, parseStringList, variantLabel } from "@/lib/catalog";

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
      select: {
        id: true,
        stock: true,
        name: true,
        priceCents: true,
        compareAtCents: true,
        costCents: true,
        published: true,
        sizeOptions: true,
        colors: true,
        soldOut: true,
      },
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

    const { tags, sizeOptions, colors, images, variants, costCents, stock, ...rest } = parsed.data;
    const tracked = await tracksVariants(db, id);
    if (stock !== undefined && tracked && variants === undefined) {
      return jsonError("This product keeps stock per size. Change it on the product's edit page.", 400);
    }
    const nextSizes = sizeOptions ?? parseStringList(target.sizeOptions);
    const nextColors = colors ?? parseColors(target.colors);
    // Per-size stock is (re)saved when the form sends its grid, or when the
    // sizes/colours of a product that already has one change.
    const saveGrid = variants !== undefined || (tracked && (sizeOptions !== undefined || colors !== undefined));
    // Older products without a grid: hand-marked sold-out sizes follow the
    // sizes/colours (a removed size or renamed colour drops its marks).
    const oldSoldOut = parseStringList(target.soldOut);
    const legacySoldOut =
      !saveGrid && (sizeOptions !== undefined || colors !== undefined) ? cleanSoldOut(oldSoldOut, nextSizes, nextColors) : null;
    const setCost = costCents !== undefined && can(admin, "finance");

    const product = await db.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          ...rest,
          ...(tags !== undefined ? { tags: tags as Prisma.InputJsonValue } : {}),
          ...(sizeOptions !== undefined ? { sizeOptions: sizeOptions as Prisma.InputJsonValue } : {}),
          ...(colors !== undefined ? { colors: colors as Prisma.InputJsonValue } : {}),
          ...(images !== undefined ? { images: images as Prisma.InputJsonValue } : {}),
          ...(setCost ? { costCents: costCents ?? null } : {}),
          ...(stock !== undefined && !saveGrid ? { stock } : {}),
          ...(legacySoldOut ? { soldOut: legacySoldOut as Prisma.InputJsonValue } : {}),
        },
      });
      if (saveGrid) await saveVariantStock(tx, id, nextSizes, nextColors.map((c) => c.name), variants ?? []);
      // Stock codes for the product and any new size/colour (existing ones never change).
      await assignSkus(tx, id);
      return tx.product.findUniqueOrThrow({ where: { id } });
    });

    // For the activity feed: sizes that ran out or came back.
    const newSoldOut = parseStringList(product.soldOut);
    const keyLabel = (k: string) => {
      const [size, color] = [k.slice(0, k.indexOf("|")), k.slice(k.indexOf("|") + 1)];
      return variantLabel(color, size) || "One Size";
    };
    const nowSoldOut = newSoldOut.filter((k) => !oldSoldOut.includes(k)).map(keyLabel);
    const backInStock = cleanSoldOut(oldSoldOut, nextSizes, nextColors)
      .filter((k) => !newSoldOut.includes(k))
      .map(keyLabel);

    // Restocked from zero → email everyone who asked to be notified.
    if (target.stock <= 0 && product.stock > 0) {
      after(() => dispatchBackInStock(product.id));
    }

    // Tell the partners: price and visibility changes by email, the rest in the feed.
    const saleChanged = target.compareAtCents !== product.compareAtCents;
    const changes = [
      // Sale first (it's what the title shows); the price line is then only
      // needed when the price moved for another reason.
      saleChanged &&
        (product.compareAtCents
          ? `On sale: ${formatPrice(product.priceCents)} instead of ${formatPrice(product.compareAtCents)} (${discountPercent(product.priceCents, product.compareAtCents)}% off)`
          : `Sale ended: back to ${formatPrice(product.priceCents)}`),
      target.priceCents !== product.priceCents &&
        !saleChanged &&
        `${product.compareAtCents ? "Sale price" : "Price"} ${formatPrice(target.priceCents)} → ${formatPrice(product.priceCents)}`,
      target.published !== product.published && (product.published ? "Now visible in the shop" : "Hidden from the shop"),
      target.stock !== product.stock && `Stock ${target.stock} → ${product.stock}`,
      nowSoldOut.length > 0 && `Sold out: ${nowSoldOut.slice(0, 12).join(", ")}${nowSoldOut.length > 12 ? "…" : ""}`,
      backInStock.length > 0 && `Back in stock: ${backInStock.slice(0, 12).join(", ")}${backInStock.length > 12 ? "…" : ""}`,
      target.costCents !== product.costCents && "Cost price updated",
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
    return NextResponse.json({ product: { id: product.id, slug: product.slug, stock: product.stock } });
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
