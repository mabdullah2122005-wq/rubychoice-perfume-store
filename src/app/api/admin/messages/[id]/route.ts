import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { csrfGuard, jsonError } from "@/lib/http";

// Delete a contact-form message once it's been handled.
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const admin = await staffFor("inbox");
    if (!admin) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const result = await db.contactMessage.deleteMany({ where: { id } });
    if (result.count === 0) return jsonError("Message not found.", 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("message delete failed:", error);
    return jsonError("Could not delete message.", 500);
  }
}
