import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getAdminUser } from "@/lib/auth";
import { campaignSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { emailConfigured, sendCampaign } from "@/lib/newsletter";

// Large lists are sent in paced batches of 100.
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const admin = await getAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    if (!emailConfigured()) {
      return jsonError("Email sending isn't set up yet: add RESEND_API_KEY in Vercel, then redeploy.", 503);
    }

    const parsed = campaignSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const { test, ...campaign } = parsed.data;

    const recipients = test
      ? [admin.email]
      : (await db.newsletterSubscriber.findMany({ select: { email: true }, take: 20_000 })).map((s) => s.email);
    if (recipients.length === 0) return jsonError("There are no subscribers yet.", 400);

    const result = await sendCampaign(
      { ...campaign, subject: test ? `[Test] ${campaign.subject}` : campaign.subject },
      recipients
    );
    return NextResponse.json({ ...result, test });
  } catch (error) {
    console.error("campaign send failed:", error);
    return jsonError("Could not send the campaign.", 500);
  }
}
