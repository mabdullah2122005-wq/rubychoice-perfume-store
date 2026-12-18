import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { wishlistSyncSchema } from "@/lib/validation";
import { csrfGuard, getClientIp, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

/**
 * Saves a copy of one device's hearted products (FavouritesSync), shown to the
 * owner as the "Customer wishlist". Gets the whole list each time: products
 * no longer on it are removed, new ones added. No account needed; when signed
 * in, the device's rows are linked to the account.
 */
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    if (!rateLimit(`wishlist:${getClientIp(request)}`, 120, 60 * 60 * 1000)) {
      return jsonError("Too many requests.", 429);
    }

    const parsed = wishlistSyncSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const { visitorId } = parsed.data;

    const [user, products] = await Promise.all([
      getCurrentUser(),
      db.product.findMany({ where: { id: { in: parsed.data.productIds } }, select: { id: true } }),
    ]);
    const productIds = products.map((p) => p.id); // deleted products drop out here

    await db.$transaction([
      db.favourite.deleteMany({ where: { visitorId, productId: { notIn: productIds } } }),
      db.favourite.createMany({
        data: productIds.map((productId) => ({ visitorId, productId, userId: user?.id ?? null })),
        skipDuplicates: true,
      }),
      ...(user ? [db.favourite.updateMany({ where: { visitorId }, data: { userId: user.id } })] : []),
    ]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("wishlist sync failed:", error);
    return jsonError("Could not save favourites.", 500);
  }
}
