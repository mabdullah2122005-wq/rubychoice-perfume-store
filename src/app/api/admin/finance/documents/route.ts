import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { documentSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { actorOf, recordActivity } from "@/lib/activity";
import { checkFinanceRefs } from "@/lib/finance";
import { dayToDate, DOCUMENT_KINDS } from "@/lib/finance-shared";

// Save a business document (agreement, invoice, licence…): a file, a link or both.
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("finance");
    if (!user) return jsonError("You don't have access to this.", 403);

    const parsed = documentSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const d = parsed.data;
    if (!d.fileId && !d.link) return jsonError("Attach a file or paste a link.", 400);
    const problem = await checkFinanceRefs(null, d.fileId);
    if (problem) return jsonError(problem, 400);

    const doc = await db.businessDocument.create({
      data: { title: d.title, kind: d.kind, date: dayToDate(d.date), notes: d.notes, link: d.link, fileId: d.fileId, createdBy: actorOf(user) },
    });
    after(() =>
      recordActivity({
        area: "finance",
        kind: "DOCUMENT",
        notify: "money",
        quiet: true,
        title: `Document saved: ${d.title}`,
        body: `${DOCUMENT_KINDS[d.kind]} · ${d.date}`,
        href: "/admin/finance/documents",
        actor: actorOf(user),
      })
    );
    return NextResponse.json({ id: doc.id }, { status: 201 });
  } catch (error) {
    console.error("document create failed:", error);
    return jsonError("Could not save the document.", 500);
  }
}
