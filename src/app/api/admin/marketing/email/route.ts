import { NextRequest, NextResponse, after } from "next/server";
import { actorOf, recordActivity } from "@/lib/activity";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { campaignSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { emailConfigured, sendCampaign } from "@/lib/newsletter";

// Large lists are sent in paced batches of 100.
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const admin = await staffFor("marketing");
    if (!admin) return jsonError("You don't have access to this.", 403);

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
    // Keep a history of real sends (tests aren't recorded).
    if (!test) {
      await db.emailCampaign
        .create({
          data: {
            subject: campaign.subject,
            heading: campaign.heading,
            body: campaign.body,
            ctaLabel: campaign.ctaLabel ?? "",
            ctaUrl: campaign.ctaUrl ?? "",
            recipients: recipients.length,
            sent: result.sent,
            failed: result.failed,
            sentBy: admin.email,
          },
        })
        .catch((e) => console.error("campaign history save failed:", e));
      after(() =>
        recordActivity({
          area: "marketing",
          kind: "CAMPAIGN",
          notify: "store",
          title: `Email campaign sent: "${campaign.subject}"`,
          body: `Sent to ${result.sent} subscriber${result.sent === 1 ? "" : "s"}${result.failed ? `, ${result.failed} failed` : ""}.`,
          href: "/admin/marketing",
          actor: actorOf(admin),
        })
      );
    }
    return NextResponse.json({ ...result, test });
  } catch (error) {
    console.error("campaign send failed:", error);
    return jsonError("Could not send the campaign.", 500);
  }
}
