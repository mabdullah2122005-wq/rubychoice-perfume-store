import { NextRequest, NextResponse } from "next/server";
import { staffFor } from "@/lib/staff";
import { reportSendSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { actorOf } from "@/lib/activity";
import { sendMonthlyReport } from "@/lib/finance-report";
import { monthKeyOf } from "@/lib/finance-shared";

// Send (or re-send with the latest numbers) a finished month's report to partners.
export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("finance");
    if (!user) return jsonError("You don't have access to this.", 403);

    const parsed = reportSendSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const { month } = parsed.data;
    if (month >= monthKeyOf(new Date())) return jsonError("A month's report can be sent once the month is over.", 400);

    const result = await sendMonthlyReport(month, { force: true, actor: actorOf(user) });
    return NextResponse.json({ ok: true, to: result.to });
  } catch (error) {
    console.error("report send failed:", error);
    return jsonError("Could not send the report.", 500);
  }
}
