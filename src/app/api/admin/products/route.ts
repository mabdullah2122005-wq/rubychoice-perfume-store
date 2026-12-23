import { NextRequest, NextResponse, after } from "next/server";
import { revalidateTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { can, staffFor } from "@/lib/staff";
import { actorOf, recordActivity } from "@/lib/activity";
import { formatPrice } from "@/lib/format";
import { productSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { saveVariantStock } from "@/lib/inventory";
import { assignSkus } from "@/lib/sku";

export async function GET() {
  const admin = await staffFor("products");
  if (!admin) return jsonError("You don't have access to this.", 403);
  const products = await db.product.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ products });
}

export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const admin = await staffFor("products");
    if (!admin) return jsonError("You don't have access to this.", 403);

    const body = await readJson(request);
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const existing = await db.product.findUnique({
      where: { slug: parsed.data.slug },
      select: { id: true },
    });
    if (existing) return jsonError("A product with this slug already exists.", 409);

    const { tags, sizeOptions, colors, images, variants, costCents, stock, ...rest } = parsed.data;
    // Cost prices are finance data: only the owner and finance staff set them.
    const cost = can(admin, "finance") ? (costCents ?? null) : null;
    const product = await db.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          ...rest,
          compareAtCents: parsed.data.compareAtCents ?? null,
          costCents: cost,
          stock: 0,
          tags: tags as Prisma.InputJsonValue,
          sizeOptions: sizeOptions as Prisma.InputJsonValue,
          colors: colors as Prisma.InputJsonValue,
          images: (colors.length ? [] : (images ?? [])) as Prisma.InputJsonValue,
          soldOut: [] as Prisma.InputJsonValue,
        },
        select: { id: true },
      });
      // Every product keeps stock per size × colour. Without a grid (an old
      // client), the one total goes on the first size.
      const grid =
        variants ??
        (stock ? [{ size: sizeOptions[0] ?? "One Size", color: colors[0]?.name ?? "", stock }] : []);
      await saveVariantStock(tx, created.id, sizeOptions, colors.map((c) => c.name), grid);
      await assignSkus(tx, created.id);
      return tx.product.findUniqueOrThrow({ where: { id: created.id } });
    });
    after(() =>
      recordActivity({
        area: "products",
        kind: "PRODUCT_NEW",
        notify: "store",
        title: `New product added: ${product.name} (${formatPrice(product.priceCents)})`,
        body: `${product.stock} in stock · ${product.published ? "visible in the shop" : "hidden for now"}`,
        href: `/admin/products/${product.id}/edit`,
        actor: actorOf(admin),
      })
    );
    revalidateTag("catalog", "max");
    return NextResponse.json({ product: { id: product.id, slug: product.slug } }, { status: 201 });
  } catch (error) {
    console.error("product create failed:", error);
    return jsonError("Could not create product.", 500);
  }
}
