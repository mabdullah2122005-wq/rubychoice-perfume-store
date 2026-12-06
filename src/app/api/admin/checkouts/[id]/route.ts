import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { draftReminderSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { emailConfigured } from "@/lib/newsletter";
import { sendCartReminderEmail } from "@/lib/email";
import { draftItems, recoverUrl } from "@/lib/checkout-drafts";

type Ctx = { params: Promise<{ id: string }> };

// Abandoned checkout: record a WhatsApp reminder (the admin sends it from
// their own WhatsApp) or send the reminder email. One email per draft.
export async function POST(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    if (!(await staffFor("orders"))) return jsonError("You don't have access to this.", 403);

    const { id } = await params;
    const parsed = draftReminderSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const draft = await db.checkoutDraft.findUnique({ where: { id } });
    if (!draft) return jsonError("Checkout not found.", 404);
    if (draft.recoveredAt) return jsonError("This checkout already became an order.", 409);

    if (parsed.data.channel === "email") {
      if (!draft.email) return jsonError("No email address for this checkout.", 400);
      if (draft.remindedAt) return jsonError("A reminder was already sent.", 409);
      if (!emailConfigured()) return jsonError("Email sending isn't set up yet: add RESEND_API_KEY in Vercel, then redeploy.", 503);
      const ok = await sendCartReminderEmail(
        draft.email,
        { name: draft.name, items: draftItems(draft.items), subtotalCents: draft.subtotalCents },
        recoverUrl(draft.token, "email")
      );
      if (!ok) return jsonError("The email could not be sent. Try again later.", 502);
    }

    await db.checkoutDraft.update({ where: { id }, data: { remindedAt: new Date() } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("checkout reminder failed:", error);
    return jsonError("Could not send the reminder.", 500);
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    if (!(await staffFor("orders"))) return jsonError("You don't have access to this.", 403);
    const { id } = await params;
    const result = await db.checkoutDraft.deleteMany({ where: { id } });
    if (result.count === 0) return jsonError("Checkout not found.", 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("checkout delete failed:", error);
    return jsonError("Could not delete.", 500);
  }
}
