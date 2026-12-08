// Monthly business report: built from the finance engine, frozen into
// FinanceReport when sent (so partners can always see exactly what they were
// sent), emailed on the 1st with a CSV of the month's records attached.
import { db } from "./db";
import { site } from "./site";
import { esc, sendEmail } from "./email";
import { formatPrice } from "./format";
import { recordActivity, button, internalShell } from "./activity";
import {
  categoryLabel,
  formatShare,
  monthLabel,
  monthRange,
  PAYMENT_METHODS,
  shiftMonth,
  splitCents,
  type PaymentMethodKey,
} from "./finance-shared";
import {
  freezeMonthCosts,
  getFinanceSettings,
  getPartners,
  monthlySeries,
  partnerBalances,
  type PeriodSummary,
  type ProfitMethod,
} from "./finance";

export type ReportPartner = {
  id: string;
  name: string;
  email: string;
  shareBps: number;
  revenueCents: number;
  expensesCents: number;
  netProfitCents: number;
  contributedCents: number; // this month
  withdrawnCents: number; // this month
  balanceCents: number; // all time, at month end
};

export type MonthlyReportData = {
  month: string;
  label: string;
  generatedAt: string;
  method: ProfitMethod;
  summary: PeriodSummary;
  previous: { month: string; revenueCents: number; expensesCents: number; netProfitCents: number };
  partners: ReportPartner[];
  unassignedProfitCents: number;
  entries: { date: string; type: string; category: string; description: string; vendor: string; method: string; amountCents: number; paidBy: string }[];
  capital: { date: string; partner: string; kind: string; amountCents: number; method: string; note: string }[];
};

const day = (d: Date) => new Date(d.getTime() + 5 * 3600_000).toISOString().slice(0, 10);

export async function buildMonthlyReport(month: string): Promise<MonthlyReportData> {
  const settings = await getFinanceSettings();
  const { start, end } = monthRange(month);
  const [series, partners, entries, capital] = await Promise.all([
    monthlySeries([shiftMonth(month, -1), month], settings.profitMethod),
    getPartners(),
    db.financeEntry.findMany({
      where: { date: { gte: start, lt: end } },
      orderBy: { date: "asc" },
      include: { paidByPartner: { select: { name: true } } },
    }),
    db.partnerTransaction.findMany({
      where: { date: { gte: start, lt: end } },
      orderBy: { date: "asc" },
      include: { partner: { select: { name: true } } },
    }),
  ]);
  const [prev, cur] = series;
  const s = cur.summary;
  const { balances, unassignedProfitCents, monthly } = await partnerBalances(partners, settings.profitMethod, end);
  const thisMonth = monthly.find((m) => m.key === month);
  // The shares that applied in this month (frozen if it was sent before;
  // partners who joined later get nothing for it).
  const holders = thisMonth?.holders ?? [];
  const shareOf = (id: string) => holders.find((h) => h.id === id)?.shareBps ?? 0;
  const revenue = splitCents(s.orders.revenueCents + s.otherIncomeCents, holders);
  const costs = splitCents(s.orders.revenueCents + s.otherIncomeCents - s.netProfitCents, holders);

  return {
    month,
    label: monthLabel(month),
    generatedAt: new Date().toISOString(),
    method: settings.profitMethod,
    summary: s,
    previous: {
      month: prev.key,
      revenueCents: prev.summary.orders.revenueCents + prev.summary.otherIncomeCents,
      expensesCents: prev.summary.orders.revenueCents + prev.summary.otherIncomeCents - prev.summary.netProfitCents,
      netProfitCents: prev.summary.netProfitCents,
    },
    partners: partners
      .filter((p) => shareOf(p.id) > 0 || p.active || balances.find((b) => b.partner.id === p.id)?.balanceCents)
      .map((p) => {
        const b = balances.find((x) => x.partner.id === p.id)!;
        const mine = capital.filter((c) => c.partnerId === p.id);
        return {
          id: p.id,
          name: p.name,
          email: p.email,
          shareBps: shareOf(p.id),
          revenueCents: revenue[p.id] ?? 0,
          expensesCents: costs[p.id] ?? 0,
          netProfitCents: thisMonth?.shares[p.id] ?? 0,
          contributedCents: mine.filter((c) => c.kind === "CONTRIBUTION").reduce((t, c) => t + c.amountCents, 0),
          withdrawnCents: mine.filter((c) => c.kind === "WITHDRAWAL").reduce((t, c) => t + c.amountCents, 0),
          balanceCents: b.balanceCents,
        };
      }),
    unassignedProfitCents,
    entries: entries.map((e) => ({
      date: day(e.date),
      type: e.type,
      category: categoryLabel(e.type, e.category),
      description: e.description,
      vendor: e.vendor,
      method: PAYMENT_METHODS[e.method as PaymentMethodKey] ?? e.method,
      amountCents: e.amountCents,
      paidBy: e.paidByPartner?.name ?? "Business",
    })),
    capital: capital.map((c) => ({
      date: day(c.date),
      partner: c.partner.name,
      kind: c.kind === "CONTRIBUTION" ? "Put money in" : "Took money out",
      amountCents: c.amountCents,
      method: PAYMENT_METHODS[c.method as PaymentMethodKey] ?? c.method,
      note: c.note,
    })),
  };
}

/** "Costs" for a report = everything between revenue and net profit. */
export const reportCostsCents = (r: MonthlyReportData) =>
  r.summary.orders.revenueCents + r.summary.otherIncomeCents - r.summary.netProfitCents;

const rupees = (cents: number) => (cents / 100).toFixed(2);
const csvCell = (v: string | number) => {
  const s = String(v);
  // Neutralise spreadsheet formulas and quote everything.
  const safe = /^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function reportCsv(r: MonthlyReportData): string {
  const s = r.summary;
  const rows: (string | number)[][] = [
    [`${site.name} — monthly report`, r.label],
    ["Profit method", r.method === "COGS" ? "Sales − cost of goods − running expenses" : "Money in − money out"],
    [],
    ["SUMMARY", "Rs"],
    ["Orders (confirmed or later)", s.orders.count],
    ["Website sales", rupees(s.orders.revenueCents)],
    ["Other income", rupees(s.otherIncomeCents)],
    ...(r.method === "COGS" ? [["Cost of goods sold", rupees(s.cogs.cents)]] : []),
    ["Expenses", rupees(s.expenses.totalCents)],
    ["Net profit", rupees(s.netProfitCents)],
    ["Cash collected from orders", rupees(s.orders.collectedCents)],
    ["Cash on delivery still with courier", rupees(s.orders.codWithCourierCents)],
    [],
    ["PARTNERS", "Share", "Profit share (Rs)", "Put in this month", "Took out this month", "Balance at month end"],
    ...r.partners.map((p) => [p.name, formatShare(p.shareBps), rupees(p.netProfitCents), rupees(p.contributedCents), rupees(p.withdrawnCents), rupees(p.balanceCents)]),
    [],
    ["EXPENSES BY CATEGORY", "Rs"],
    ...s.expenses.byCategory.map((c) => [c.label, rupees(c.cents)]),
    [],
    ["ALL RECORDS", "Type", "Category", "Description", "Supplier / customer", "Paid with", "Paid by", "Amount (Rs)"],
    ...r.entries.map((e) => [e.date, e.type === "EXPENSE" ? "Expense" : "Income", e.category, e.description, e.vendor, e.method, e.paidBy, rupees(e.amountCents)]),
    [],
    ["PARTNER MONEY", "Partner", "What", "Paid with", "Note", "Amount (Rs)"],
    ...r.capital.map((c) => [c.date, c.partner, c.kind, c.method, c.note, rupees(c.amountCents)]),
  ];
  // BOM so Excel opens it as UTF-8.
  return "﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function reportEmailHtml(r: MonthlyReportData): string {
  const s = r.summary;
  const change = (now: number, before: number) => {
    if (!before) return "";
    const pct = Math.round(((now - before) / Math.abs(before)) * 100);
    return ` <span style="font-size:11px;color:${pct >= 0 ? "#1f6f43" : "#7a1f33"};">${pct >= 0 ? "▲" : "▼"} ${Math.abs(pct)}% vs ${monthLabel(r.previous.month, true)}</span>`;
  };
  const line = (label: string, value: string, strong = false) =>
    `<tr><td style="padding:7px 0;font-size:13px;border-bottom:1px solid #f1ece4;${strong ? "font-weight:bold;" : ""}">${label}</td><td style="padding:7px 0;font-size:13px;text-align:right;border-bottom:1px solid #f1ece4;${strong ? "font-weight:bold;" : ""}">${value}</td></tr>`;
  const partnerRows = r.partners
    .map(
      (p) => `<tr>
        <td style="padding:7px 6px 7px 0;font-size:13px;border-bottom:1px solid #f1ece4;">${esc(p.name)}<br/><span style="font-size:11px;color:#8a8480;">${formatShare(p.shareBps)}</span></td>
        <td style="padding:7px 6px;font-size:13px;text-align:right;border-bottom:1px solid #f1ece4;">${formatPrice(p.netProfitCents)}</td>
        <td style="padding:7px 6px;font-size:13px;text-align:right;border-bottom:1px solid #f1ece4;">${formatPrice(p.withdrawnCents)}</td>
        <td style="padding:7px 0 7px 6px;font-size:13px;text-align:right;border-bottom:1px solid #f1ece4;font-weight:bold;">${formatPrice(p.balanceCents)}</td>
      </tr>`
    )
    .join("");
  const cats = s.expenses.byCategory.map((c) => line(esc(c.label), formatPrice(c.cents))).join("");

  return internalShell(
    `${esc(r.label)} report`,
    `<table style="width:100%;border-collapse:collapse;">
       ${line("Orders", String(s.orders.count))}
       ${line("Website sales", formatPrice(s.orders.revenueCents) + change(s.orders.revenueCents + s.otherIncomeCents, r.previous.revenueCents))}
       ${s.otherIncomeCents ? line("Other income", formatPrice(s.otherIncomeCents)) : ""}
       ${r.method === "COGS" ? line("Cost of goods sold", formatPrice(s.cogs.cents)) : ""}
       ${line(r.method === "COGS" ? "Running expenses" : "Expenses", formatPrice(r.method === "COGS" ? s.expenses.runningCents : s.expenses.totalCents))}
       ${line("Net profit", formatPrice(s.netProfitCents) + change(s.netProfitCents, r.previous.netProfitCents), true)}
     </table>
     <p style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#6f6f6a;margin:22px 0 6px;">Each partner</p>
     <table style="width:100%;border-collapse:collapse;">
       <tr style="font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#8a8480;">
         <td style="padding-bottom:4px;">Partner</td><td style="text-align:right;">Profit share</td><td style="text-align:right;">Took out</td><td style="text-align:right;">Balance</td>
       </tr>
       ${partnerRows || `<tr><td style="font-size:13px;color:#8a8480;padding:8px 0;">No partners set up yet.</td></tr>`}
     </table>
     ${cats ? `<p style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#6f6f6a;margin:22px 0 6px;">Where the money went</p><table style="width:100%;border-collapse:collapse;">${cats}</table>` : ""}
     <p style="font-size:12px;color:#6f6f6a;line-height:1.6;margin:18px 0 0;">
       Cash collected from orders: ${formatPrice(s.orders.collectedCents)} · Cash on delivery still with the courier: ${formatPrice(s.orders.codWithCourierCents)}.
       Every record is in the attached spreadsheet.
     </p>
     ${button(`${site.url}/admin/finance/reports/${r.month}`, "Open the full report")}`
  );
}

/**
 * Freezes and emails a month's report to partners who want it.
 * Without `force`, a month is only ever sent once (safe to call repeatedly).
 */
export async function sendMonthlyReport(
  month: string,
  opts: { force?: boolean; actor?: string } = {}
): Promise<{ sent: boolean; to: string[]; reason?: string }> {
  const existing = await db.financeReport.findUnique({ where: { month }, select: { sentAt: true } });
  if (existing?.sentAt && !opts.force) return { sent: false, to: [], reason: "already sent" };

  await freezeMonthCosts(month);
  const report = await buildMonthlyReport(month);
  const data = JSON.parse(JSON.stringify(report));
  await db.financeReport.upsert({ where: { month }, update: { data }, create: { month, data } });
  // Claim the send (a second cron run at the same moment gets count 0).
  if (!opts.force) {
    const claim = await db.financeReport.updateMany({ where: { month, sentAt: null }, data: { sentAt: new Date() } });
    if (claim.count === 0) return { sent: false, to: [], reason: "already sent" };
  }

  const recipients = await db.partner.findMany({ where: { active: true, monthlyReport: true }, select: { email: true } });
  const to = recipients.map((p) => p.email);
  if (to.length) {
    await sendEmail({
      to,
      subject: `${report.label} report: ${formatPrice(report.summary.netProfitCents)} net profit · ${site.name}`,
      html: reportEmailHtml(report),
      attachments: [
        { filename: `ruby-choice-${month}-report.csv`, content: Buffer.from(reportCsv(report), "utf8").toString("base64") },
      ],
    });
  }
  await db.financeReport.update({ where: { month }, data: { sentTo: to, sentAt: new Date() } });
  await recordActivity({
    area: "finance",
    kind: "REPORT",
    title: `${report.label} report ${opts.force ? "re-sent" : "sent"} to ${to.length} partner${to.length === 1 ? "" : "s"}`,
    body: `Net profit ${formatPrice(report.summary.netProfitCents)} on ${formatPrice(report.summary.orders.revenueCents)} of sales.`,
    href: `/admin/finance/reports/${month}`,
    actor: opts.actor ?? "",
    notify: "money",
    quiet: true, // the report email itself is the notification
  });
  return { sent: true, to };
}
