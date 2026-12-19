import { NextRequest, NextResponse, after } from "next/server";
import { revalidateTag } from "next/cache";
import { recordActivity } from "@/lib/activity";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { reviewSchema } from "@/lib/validation";
import { csrfGuard, getClientIp, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const product = await db.product.findUnique({
    where: { slug },
    select: { id: true, published: true },
  });
  if (!product || !product.published) return jsonError("Product not found.", 404);

  // ?mine=1: the signed-in shopper's own review, so the (pre-built) product
  // page's review form can offer to update it.
  if (request.nextUrl.searchParams.get("mine") === "1") {
    const user = await getCurrentUser();
    const mine = user
      ? await db.review.findUnique({
          where: { userId_productId: { userId: user.id, productId: product.id } },
          select: { rating: true, title: true, body: true },
        })
      : null;
    return NextResponse.json({ mine }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const reviews = await db.review.findMany({
    where: { productId: product.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      rating: true,
      title: true,
      body: true,
      authorName: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ reviews });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    // Reviews are open to everyone — no account required.
    const user = await getCurrentUser();

    if (!rateLimit(`review:${getClientIp(request)}`, 8, 60 * 60 * 1000)) {
      return jsonError("Too many reviews — try again later.", 429);
    }

    const { slug } = await params;
    const product = await db.product.findUnique({
      where: { slug },
      select: { id: true, published: true, name: true },
    });
    if (!product || !product.published) return jsonError("Product not found.", 404);

    const body = await readJson(request);
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const authorName = user ? user.name : (parsed.data.name ?? "").trim();
    if (!authorName) {
      return jsonError("Please enter your name to post a review.", 400);
    }
    const data = {
      rating: parsed.data.rating,
      title: parsed.data.title,
      body: parsed.data.body,
      authorName,
    };

    // Signed-in shoppers get one editable review per product; guests simply
    // add a new one (rate-limited above).
    const review = user
      ? await db.review.upsert({
          where: { userId_productId: { userId: user.id, productId: product.id } },
          update: data,
          create: { ...data, userId: user.id, productId: product.id },
          select: { id: true, rating: true, title: true, body: true, authorName: true, createdAt: true },
        })
      : await db.review.create({
          data: { ...data, productId: product.id },
          select: { id: true, rating: true, title: true, body: true, authorName: true, createdAt: true },
        });

    // Expired at once (not "max"): the form refreshes the page straight away
    // and the shopper should see their own review on it.
    revalidateTag("catalog", { expire: 0 });
    after(() =>
      recordActivity({
        area: "reviews",
        kind: "REVIEW_NEW",
        notify: "store",
        // Bad reviews deserve a quick reply: email those at once.
        quiet: review.rating >= 3,
        title: `New ${review.rating}★ review on ${product.name}`,
        body: `${review.authorName}: ${review.title}`,
        href: "/admin/reviews",
      })
    );
    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error("review save failed:", error);
    return jsonError("Could not save review.", 500);
  }
}
