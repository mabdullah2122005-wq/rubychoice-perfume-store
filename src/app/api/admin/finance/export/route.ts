import { NextRequest, NextResponse } from "next/server";
import { staffFor } from "@/lib/staff";
import { jsonError } from "@/lib/http";
import { buildMonthlyReport, reportCsv } from "@/lib/finance-report";
import { isMonthKey, monthKeyOf } from "@/lib/finance-shared";

// A month's full records as a spreadsheet (opens in Excel / Google Sheets).
export async function GET(request: NextRequest) {
  if (!(await staffFor("finance"))) return jsonError("You don't have access to this.", 403);
  const raw = request.nextUrl.searchParams.get("month");
  const month = isMonthKey(raw) ? raw : monthKeyOf(new Date());
  const csv = reportCsv(await buildMonthlyReport(month));
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ruby-choice-${month}-finance.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
