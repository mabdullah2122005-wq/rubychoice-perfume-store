import { NextRequest, NextResponse } from "next/server";
import { sendDailySummary } from "@/lib/activity";
import { createRecurringEntries, maybeSendLastMonthReport } from "@/lib/finance-cron";

// Vercel Cron, every day at 03:00 UTC (08:00 Pakistan time) — see vercel.json.
// 1) monthly repeating expenses, 2) last month's report (on/after the 1st,
// once), 3) yesterday's summary email. Every job is idempotent, so if
// CRON_SECRET isn't set, an extra call can't send anything twice.
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const run = async <T,>(name: string, job: () => Promise<T>) => {
    try {
      return { [name]: await job() };
    } catch (error) {
      console.error(`cron ${name} failed:`, error);
      return { [name]: { error: true } };
    }
  };
  const results = {
    ...(await run("recurring", () => createRecurringEntries(now))),
    ...(await run("monthlyReport", () => maybeSendLastMonthReport(now))),
    ...(await run("dailySummary", () => sendDailySummary(now))),
  };
  return NextResponse.json({ ok: true, at: now.toISOString(), ...results });
}
