import { NextRequest, NextResponse } from "next/server";
import { sendDailySummary } from "@/lib/activity";
import { createRecurringEntries, maybeSendLastMonthReport } from "@/lib/finance-cron";
import { sendConfirmationReminders } from "@/lib/whatsapp";

// Vercel Cron, every day at 03:00 UTC (08:00 Pakistan time) — see vercel.json.
// 1) monthly repeating expenses, 2) last month's report (on/after the 1st,
// once), 3) yesterday's summary email. Every job is idempotent.
//
// With CRON_SECRET set, only Vercel Cron can call this. Without it anyone can,
// so then it only works in the hours Vercel may run it (a stranger can't send
// the summary early) and the answer gives nothing away (it holds the
// partners' email addresses).
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const hour = now.getUTCHours();
  if (!secret && (hour < 3 || hour >= 5)) return NextResponse.json({ ok: true });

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
    // COD orders nobody answered yet: one WhatsApp reminder (when WhatsApp is set up).
    ...(await run("whatsappReminders", () => sendConfirmationReminders(now))),
  };
  return NextResponse.json(secret ? { ok: true, at: now.toISOString(), ...results } : { ok: true });
}
