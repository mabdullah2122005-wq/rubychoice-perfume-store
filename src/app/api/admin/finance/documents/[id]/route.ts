import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { csrfGuard, jsonError } from "@/lib/http";
import { actorOf, recordActivity } from "@/lib/activity";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("finance");
    if (!user) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const doc = await db.businessDocument.findUnique({ where: { id } });
    if (!doc) return jsonError("Not found.", 404);
    await db.businessDocument.delete({ where: { id } });
    if (doc.fileId) {
      const stillUsed = await db.financeEntry.count({ where: { fileId: doc.fileId } });
      if (!stillUsed) await db.storedFile.deleteMany({ where: { id: doc.fileId } });
    }
    after(() =>
      recordActivity({
        area: "finance",
        kind: "DOCUMENT_DELETE",
        notify: "money",
        title: `Document deleted: ${doc.title}`,
        href: "/admin/finance/documents",
        actor: actorOf(user),
      })
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("document delete failed:", error);
    return jsonError("Could not delete the document.", 500);
  }
}
