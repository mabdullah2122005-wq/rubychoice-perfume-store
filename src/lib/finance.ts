// Finance engine for /admin/finance, the monthly report and the daily
// summary: profit & loss, cash, and each partner's share and balance.
//
// Two profit methods (Finance settings):
//  SIMPLE  net profit = website sales + other income − every expense
//          (stock purchases included). Easiest to follow: money in − money out.
//  COGS    gross profit = sales − cost of the items sold (product cost prices);
//          net profit = gross profit + other income − running expenses
//          (stock purchases are left out: they turn into cost of goods when sold).
import { db } from "./db";
import {
  EXPENSE_CATEGORIES,
  dayKeyOf,
  dayRange,
  monthKeyOf,
  monthRange,
  monthsBetween,
  splitCents,
  type ExpenseCategory,
  type ShareHolder,
} from "./finance-shared";

/** End of today in Pakistan time (entries are dated midday, so "now" would miss today's). */
export const endOfToday = () => dayRange(dayKeyOf(new Date())).end;

/** Orders that count as sales (pending = not confirmed yet; cancelled never). */
export const SALE_STATUSES = ["CONFIRMED", "PAID", "SHIPPED", "DELIVERED"];

export type ProfitMethod = "SIMPLE" | "COGS";

export type FinanceSettingsData = {
  profitMethod: ProfitMethod;
  openingCashCents: number;
  budgets: Partial<Record<ExpenseCategory, number>>;
  reportsFrom: string;
};

export async function getFinanceSettings(): Promise<FinanceSettingsData> {
  const row = await db.financeSettings.findUnique({ where: { id: "main" } });
  const budgets =
    row?.budgets && typeof row.budgets === "object" && !Array.isArray(row.budgets)
      ? (row.budgets as Partial<Record<ExpenseCategory, number>>)
      : {};
  return {
    profitMethod: row?.profitMethod === "COGS" ? "COGS" : "SIMPLE",
    openingCashCents: row?.openingCashCents ?? 0,
    budgets,
    reportsFrom: row?.reportsFrom ?? "",
  };
}

export type PartnerLite = {
  id: string;
  name: string;
  email: string;
  phone: string;
  shareBps: number;
  active: boolean;
  joinedAt: Date;
};

export async function getPartners(): Promise<PartnerLite[]> {
  return db.partner.findMany({
    // The order they were entered in (ids break ties within one save).
    orderBy: [{ active: "desc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { id: true, name: true, email: true, phone: true, shareBps: true, active: true, joinedAt: true },
  });
}

// ---- raw data for a period ----
type OrderRow = {
  createdAt: Date;
  status: string;
  paymentMethod: string;
  totalCents: number;
  shippingCents: number;
  discountCents: number;
  items: { quantity: number; priceCents: number; costCents: number | null; name: string; productId: string | null; product: { costCents: number | null } | null }[];
};
type EntryRow = { date: Date; type: string; category: string; amountCents: number; paidByPartnerId: string | null };
type CapitalRow = { date: Date; partnerId: string; kind: string; amountCents: number };
type PeriodData = { orders: OrderRow[]; entries: EntryRow[]; capital: CapitalRow[] };

async function loadPeriod(start: Date | null, end: Date): Promise<PeriodData> {
  const range = (field: "createdAt" | "date") => ({ [field]: { ...(start ? { gte: start } : {}), lt: end } });
  const [orders, entries, capital] = await Promise.all([
    db.order.findMany({
      where: range("createdAt"),
      select: {
        createdAt: true,
        status: true,
        paymentMethod: true,
        totalCents: true,
        shippingCents: true,
        discountCents: true,
        items: {
          select: { quantity: true, priceCents: true, costCents: true, name: true, productId: true, product: { select: { costCents: true } } },
        },
      },
    }),
    db.financeEntry.findMany({
      where: range("date"),
      select: { date: true, type: true, category: true, amountCents: true, paidByPartnerId: true },
    }),
    db.partnerTransaction.findMany({
      where: range("date"),
      select: { date: true, partnerId: true, kind: true, amountCents: true },
    }),
  ]);
  return { orders, entries, capital };
}

export type PeriodSummary = {
  method: ProfitMethod;
  orders: {
    count: number;
    itemsSold: number;
    grossSalesCents: number; // item prices × quantity
    discountCents: number;
    shippingCents: number; // delivery charged to customers
    revenueCents: number; // what customers pay in total
    aovCents: number;
    pending: { count: number; cents: number };
    cancelled: { count: number; cents: number };
    collectedCents: number; // money actually received (COD delivered, online paid)
    codWithCourierCents: number; // COD orders shipped, cash still with the courier
    uncollectedCents: number; // confirmed sales not paid yet
  };
  cogs: { cents: number; itemsMissingCost: number };
  expenses: {
    totalCents: number;
    stockCents: number;
    runningCents: number; // everything except stock purchases
    byCategory: { key: ExpenseCategory; label: string; cents: number }[];
  };
  otherIncomeCents: number;
  adSpendCents: number;
  roas: number | null; // website sales per rupee of ads
  grossProfitCents: number; // sales − cost of goods
  netProfitCents: number;
  marginPct: number | null;
  capital: { contributionsCents: number; withdrawalsCents: number; paidByPartnersCents: number };
  cash: { inCents: number; outCents: number; netCents: number };
  topProducts: { name: string; quantity: number; revenueCents: number }[];
};

const sum = <T>(rows: T[], f: (r: T) => number) => rows.reduce((s, r) => s + f(r), 0);

/** Pure: turns a period's raw rows into every number the finance pages show. */
export function summarize(data: PeriodData, method: ProfitMethod): PeriodSummary {
  const sales = data.orders.filter((o) => SALE_STATUSES.includes(o.status));
  const pending = data.orders.filter((o) => o.status === "PENDING");
  const cancelled = data.orders.filter((o) => o.status === "CANCELLED");
  const isCollected = (o: OrderRow) =>
    o.paymentMethod === "COD" ? o.status === "DELIVERED" : ["PAID", "SHIPPED", "DELIVERED"].includes(o.status);

  const items = sales.flatMap((o) => o.items);
  const unitCost = (i: OrderRow["items"][number]) => i.costCents ?? i.product?.costCents ?? null;
  const revenueCents = sum(sales, (o) => o.totalCents);
  const collectedCents = sum(sales.filter(isCollected), (o) => o.totalCents);

  const expenseRows = data.entries.filter((e) => e.type === "EXPENSE");
  const byCat = new Map<string, number>();
  for (const e of expenseRows) byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amountCents);
  const totalExpenses = sum(expenseRows, (e) => e.amountCents);
  const stockCents = byCat.get("STOCK") ?? 0;
  const otherIncomeCents = sum(data.entries.filter((e) => e.type === "INCOME"), (e) => e.amountCents);
  const cogsCents = sum(items, (i) => (unitCost(i) ?? 0) * i.quantity);
  const adSpendCents = byCat.get("ADS") ?? 0;

  const grossProfitCents = revenueCents - cogsCents;
  const netProfitCents =
    method === "COGS"
      ? grossProfitCents + otherIncomeCents - (totalExpenses - stockCents)
      : revenueCents + otherIncomeCents - totalExpenses;

  const paidByPartnersCents = sum(expenseRows.filter((e) => e.paidByPartnerId), (e) => e.amountCents);
  const contributionsCents = sum(data.capital.filter((c) => c.kind === "CONTRIBUTION"), (c) => c.amountCents);
  const withdrawalsCents = sum(data.capital.filter((c) => c.kind === "WITHDRAWAL"), (c) => c.amountCents);
  const cashIn = collectedCents + otherIncomeCents + contributionsCents;
  const cashOut = totalExpenses - paidByPartnersCents + withdrawalsCents;

  const products = new Map<string, { name: string; quantity: number; revenueCents: number }>();
  for (const i of items) {
    const key = i.productId ?? i.name;
    const row = products.get(key) ?? { name: i.name.replace(/\s*\(.*\)$/, ""), quantity: 0, revenueCents: 0 };
    row.quantity += i.quantity;
    row.revenueCents += i.priceCents * i.quantity;
    products.set(key, row);
  }

  return {
    method,
    orders: {
      count: sales.length,
      itemsSold: sum(items, (i) => i.quantity),
      grossSalesCents: sum(items, (i) => i.priceCents * i.quantity),
      discountCents: sum(sales, (o) => o.discountCents),
      shippingCents: sum(sales, (o) => o.shippingCents),
      revenueCents,
      aovCents: sales.length ? Math.round(revenueCents / sales.length) : 0,
      pending: { count: pending.length, cents: sum(pending, (o) => o.totalCents) },
      cancelled: { count: cancelled.length, cents: sum(cancelled, (o) => o.totalCents) },
      collectedCents,
      codWithCourierCents: sum(sales.filter((o) => o.paymentMethod === "COD" && o.status === "SHIPPED"), (o) => o.totalCents),
      uncollectedCents: revenueCents - collectedCents,
    },
    cogs: { cents: cogsCents, itemsMissingCost: sum(items.filter((i) => unitCost(i) === null), (i) => i.quantity) },
    expenses: {
      totalCents: totalExpenses,
      stockCents,
      runningCents: totalExpenses - stockCents,
      byCategory: [...byCat.entries()]
        .map(([key, cents]) => ({
          key: key as ExpenseCategory,
          label: EXPENSE_CATEGORIES[key as ExpenseCategory]?.label ?? key,
          cents,
        }))
        .sort((a, b) => b.cents - a.cents),
    },
    otherIncomeCents,
    adSpendCents,
    roas: adSpendCents > 0 ? revenueCents / adSpendCents : null,
    grossProfitCents,
    netProfitCents,
    marginPct: revenueCents + otherIncomeCents > 0 ? (netProfitCents / (revenueCents + otherIncomeCents)) * 100 : null,
    capital: { contributionsCents, withdrawalsCents, paidByPartnersCents },
    cash: { inCents: cashIn, outCents: cashOut, netCents: cashIn - cashOut },
    topProducts: [...products.values()].sort((a, b) => b.revenueCents - a.revenueCents).slice(0, 8),
  };
}

export async function periodSummary(start: Date, end: Date, method: ProfitMethod): Promise<PeriodSummary> {
  return summarize(await loadPeriod(start, end), method);
}

/** Splits all of a period's raw data into Pakistan-time months. */
function bucketByMonth(data: PeriodData): Map<string, PeriodData> {
  const out = new Map<string, PeriodData>();
  const get = (k: string) => {
    let b = out.get(k);
    if (!b) out.set(k, (b = { orders: [], entries: [], capital: [] }));
    return b;
  };
  for (const o of data.orders) get(monthKeyOf(o.createdAt)).orders.push(o);
  for (const e of data.entries) get(monthKeyOf(e.date)).entries.push(e);
  for (const c of data.capital) get(monthKeyOf(c.date)).capital.push(c);
  return out;
}

/** Month-by-month summaries for consecutive months (one database round trip). */
export async function monthlySeries(keys: string[], method: ProfitMethod): Promise<{ key: string; summary: PeriodSummary }[]> {
  if (keys.length === 0) return [];
  const data = await loadPeriod(monthRange(keys[0]).start, monthRange(keys[keys.length - 1]).end);
  const buckets = bucketByMonth(data);
  return keys.map((key) => ({ key, summary: summarize(buckets.get(key) ?? { orders: [], entries: [], capital: [] }, method) }));
}

/** First month with any sale, expense or partner transaction (business start). */
export async function firstActivityMonth(): Promise<string | null> {
  const [o, e, c] = await Promise.all([
    db.order.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
    db.financeEntry.findFirst({ orderBy: { date: "asc" }, select: { date: true } }),
    db.partnerTransaction.findFirst({ orderBy: { date: "asc" }, select: { date: true } }),
  ]);
  const dates = [o?.createdAt, e?.date, c?.date].filter((d): d is Date => Boolean(d));
  if (dates.length === 0) return null;
  return monthKeyOf(new Date(Math.min(...dates.map((d) => d.getTime()))));
}

/** Shares used for a month: the frozen report's if it was sent, else today's. */
async function sharesByMonth(partners: PartnerLite[]): Promise<(key: string) => ShareHolder[]> {
  const reports = await db.financeReport.findMany({ where: { sentAt: { not: null } }, select: { month: true, data: true } });
  const frozen = new Map<string, ShareHolder[]>();
  for (const r of reports) {
    const list = (r.data as { partners?: { id: string; shareBps: number }[] } | null)?.partners;
    if (Array.isArray(list)) frozen.set(r.month, list.map((p) => ({ id: p.id, shareBps: p.shareBps })));
  }
  return (key) =>
    frozen.get(key) ??
    partners.filter((p) => p.active && monthKeyOf(p.joinedAt) <= key).map((p) => ({ id: p.id, shareBps: p.shareBps }));
}

export type PartnerBalance = {
  partner: PartnerLite;
  contributedCents: number; // money put in
  paidForBusinessCents: number; // business expenses paid from their own pocket
  profitShareCents: number; // their share of profit (or loss) so far
  withdrawnCents: number; // money taken out
  balanceCents: number; // what the business owes them (their equity)
};

/**
 * Each partner's running account up to `until` (default now): money in,
 * expenses paid personally, profit share month by month, withdrawals.
 */
export async function partnerBalances(
  partners: PartnerLite[],
  method: ProfitMethod,
  until: Date = endOfToday()
): Promise<{
  balances: PartnerBalance[];
  unassignedProfitCents: number;
  /** Per month: net profit, each partner's part, and the shares used to split it. */
  monthly: { key: string; netProfitCents: number; shares: Record<string, number>; holders: ShareHolder[] }[];
}> {
  const first = await firstActivityMonth();
  const data = first ? await loadPeriod(monthRange(first).start, until) : { orders: [], entries: [], capital: [] };
  const buckets = bucketByMonth(data);
  const holdersFor = await sharesByMonth(partners);

  const profit: Record<string, number> = Object.fromEntries(partners.map((p) => [p.id, 0]));
  let unassignedProfitCents = 0;
  const monthly: { key: string; netProfitCents: number; shares: Record<string, number>; holders: ShareHolder[] }[] = [];
  if (first) {
    for (const key of monthsBetween(first, monthKeyOf(new Date(until.getTime() - 1)))) {
      const s = summarize(buckets.get(key) ?? { orders: [], entries: [], capital: [] }, method);
      const holders = holdersFor(key);
      const shares = holders.length ? splitCents(s.netProfitCents, holders) : {};
      if (!holders.length) unassignedProfitCents += s.netProfitCents;
      for (const [id, cents] of Object.entries(shares)) profit[id] = (profit[id] ?? 0) + cents;
      monthly.push({ key, netProfitCents: s.netProfitCents, shares, holders });
    }
  }

  const balances = partners.map((partner) => {
    const mine = data.capital.filter((c) => c.partnerId === partner.id);
    const contributedCents = sum(mine.filter((c) => c.kind === "CONTRIBUTION"), (c) => c.amountCents);
    const withdrawnCents = sum(mine.filter((c) => c.kind === "WITHDRAWAL"), (c) => c.amountCents);
    const paidForBusinessCents = sum(
      data.entries.filter((e) => e.type === "EXPENSE" && e.paidByPartnerId === partner.id),
      (e) => e.amountCents
    );
    const profitShareCents = profit[partner.id] ?? 0;
    return {
      partner,
      contributedCents,
      paidForBusinessCents,
      profitShareCents,
      withdrawnCents,
      balanceCents: contributedCents + paidForBusinessCents + profitShareCents - withdrawnCents,
    };
  });
  return { balances, unassignedProfitCents, monthly };
}

/** Estimated cash the business holds now: opening cash + all money in − all money out. */
export async function cashOnHand(openingCashCents: number, method: ProfitMethod): Promise<number> {
  const first = await firstActivityMonth();
  if (!first) return openingCashCents;
  const all = summarize(await loadPeriod(monthRange(first).start, endOfToday()), method);
  return openingCashCents + all.cash.netCents;
}

/**
 * Locks in cost prices for a month's sold items (copies the product's current
 * cost onto order lines that have none), so later cost edits don't change
 * that month's profit. Called when the month's report is sent.
 */
export async function freezeMonthCosts(key: string): Promise<number> {
  const { start, end } = monthRange(key);
  const items = await db.orderItem.findMany({
    where: { costCents: null, order: { createdAt: { gte: start, lt: end } }, product: { costCents: { not: null } } },
    select: { id: true, product: { select: { costCents: true } } },
  });
  const byCost = new Map<number, string[]>();
  for (const i of items) {
    const c = i.product?.costCents;
    if (c === null || c === undefined) continue;
    byCost.set(c, [...(byCost.get(c) ?? []), i.id]);
  }
  for (const [costCents, ids] of byCost) {
    await db.orderItem.updateMany({ where: { id: { in: ids } }, data: { costCents } });
  }
  return items.length;
}

/** The partner record of a signed-in back-office user (matched by email). */
export async function partnerForEmail(email: string) {
  return db.partner.findFirst({ where: { email: email.toLowerCase() } });
}

/** Entry/document references must exist: the partner who paid, the uploaded file. */
export async function checkFinanceRefs(partnerId: string | null, fileId: string | null): Promise<string | null> {
  if (partnerId && !(await db.partner.findUnique({ where: { id: partnerId }, select: { id: true } }))) {
    return "That partner doesn't exist.";
  }
  if (fileId && !(await db.storedFile.findUnique({ where: { id: fileId }, select: { id: true } }))) {
    return "The uploaded file was lost. Please attach it again.";
  }
  return null;
}
