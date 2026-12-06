import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { csrfGuard, jsonError } from "@/lib/http";

// Remove a review (spam, abuse, wrong product).
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const admin = await staffFor("reviews");
    if (!admin) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const result = await db.review.deleteMany({ where: { id } });
    if (result.count === 0) return jsonError("Review not found.", 404);

    // Ratings feed product pages and listings.
    revalidateTag("catalog", "max");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("review delete failed:", error);
    return jsonError("Could not delete review.", 500);
  }
}
