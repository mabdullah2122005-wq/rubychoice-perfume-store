// Sales reports for /admin/analytics and the admin home page.
// "Sales" = every order except cancelled ones (COD orders are revenue once
// placed; cancelled ones are tracked separately as the cancellation rate).
import { db } from "./db";
import { DAY, PKT_OFFSET, parseRange, pctChange } from "./admin-utils";
import { channelOf } from "./attribution";

export type SalesPoint = { label: string; tip: string; cents: number; orders: number };

const pk = (t: number, o: Intl.DateTimeFormatOptions) =>
  new Date(t).toLocaleDateString("en-GB", { ...o, timeZone: "Asia/Karachi" });

type Bucket = SalesPoint & { start: number; end: number };

/** Day buckets up to a month, weeks for a quarter, calendar months for a year. */
function makeBuckets(from: Date, days: number): Bucket[] {
  const start0 = from.getTime();
  const end = start0 + days * DAY;
  const out: Bucket[] = [];
  const push = (start: number, stop: number, label: string, tip: string) =>
    out.push({ start, end: Math.min(stop, end), label, tip, cents: 0, orders: 0 });

  if (days <= 31) {
    for (let t = start0; t < end; t += DAY) {
      push(t, t + DAY, pk(t, { day: "numeric", month: "short" }), pk(t, { weekday: "short", day: "numeric", month: "short" }));
    }
  } else if (days <= 120) {
    for (let t = start0; t < end; t += 7 * DAY) {
      const last = Math.min(t + 7 * DAY, end) - DAY;
      push(t, t + 7 * DAY, pk(t, { day: "numeric", month: "short" }), `${pk(t, { day: "numeric", month: "short" })} – ${pk(last, { day: "numeric", month: "short" })}`);
    }
  } else {
    const wall = new Date(start0 + PKT_OFFSET);
    let y = wall.getUTCFullYear();
    let m = wall.getUTCMonth();
    let t = start0;
    while (t < end) {
      const next = Date.UTC(m === 11 ? y + 1 : y, (m + 1) % 12, 1) - PKT_OFFSET;
      push(t, next, pk(t, { month: "short" }), pk(t, { month: "long", year: "numeric" }));
      t = next;
      m = (m + 1) % 12;
      if (m === 0) y += 1;
    }
  }
  return out;
}

type OrderLite = {
  email: string;
  status: string;
  totalCents: number;
  discountCents: number;
  items: { quantity: number }[];
};

function summarize(orders: OrderLite[], seenBefore: Set<string>) {
  const sales = orders.filter((o) => o.status !== "CANCELLED");
  const salesCents = sales.reduce((s, o) => s + o.totalCents, 0);
  const perEmail = new Map<string, number>();
  for (const o of sales) perEmail.set(o.email.toLowerCase(), (perEmail.get(o.email.toLowerCase()) ?? 0) + 1);
  const returning = [...perEmail].filter(([e, n]) => n > 1 || seenBefore.has(e)).length;
  return {
    salesCents,
    orders: sales.length,
    aovCents: sales.length ? Math.round(salesCents / sales.length) : 0,
    units: sales.reduce((s, o) => s + o.items.reduce((u, i) => u + i.quantity, 0), 0),
    discountCents: sales.reduce((s, o) => s + o.discountCents, 0),
    cancelRate: orders.length ? Math.round(((orders.length - sales.length) / orders.length) * 1000) / 10 : 0,
    customers: perEmail.size,
    returning,
    returningRate: perEmail.size ? Math.round((returning / perEmail.size) * 1000) / 10 : 0,
  };
}

/** Emails (lower-case) that had a non-cancelled order before `before`. */
async function customersBefore(emails: string[], before: Date): Promise<Set<string>> {
  if (emails.length === 0) return new Set();
  const groups = await db.order.groupBy({
    by: ["email"],
    where: { email: { in: emails }, createdAt: { lt: before }, status: { not: "CANCELLED" } },
  });
  return new Set(groups.map((g) => g.email.toLowerCase()));
}

const titleCase = (s: string) => s.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());

type Row = { key: string; label: string; cents: number; count: number; extra?: number };

function rank(map: Map<string, Row>, limit = 8): Row[] {
  return [...map.values()].sort((a, b) => b.cents - a.cents || b.count - a.count).slice(0, limit);
}

function add(map: Map<string, Row>, key: string, label: string, cents: number, count = 1, extra = 0) {
  const row = map.get(key) ?? { key, label, cents: 0, count: 0, extra: 0 };
  row.cents += cents;
  row.count += count;
  row.extra = (row.extra ?? 0) + extra;
  map.set(key, row);
}

export async function getAnalytics(rangeKey?: string | string[]) {
  const range = parseRange(rangeKey);

  const [current, previous] = await Promise.all([
    db.order.findMany({
      where: { createdAt: { gte: range.from } },
      select: {
        email: true,
        status: true,
        totalCents: true,
        discountCents: true,
        paymentMethod: true,
        couponCode: true,
        autoDiscountName: true,
        autoDiscountCents: true,
        utmSource: true,
        utmMedium: true,
        utmCampaign: true,
        referrer: true,
        city: true,
        province: true,
        createdAt: true,
        items: {
          select: {
            name: true,
            quantity: true,
            priceCents: true,
            productId: true,
            product: { select: { name: true, category: true } },
          },
        },
      },
    }),
    db.order.findMany({
      where: { createdAt: { gte: range.prevFrom, lt: range.from } },
      select: { email: true, status: true, totalCents: true, discountCents: true, items: { select: { quantity: true } } },
    }),
  ]);

  const emailsOf = (list: OrderLite[]) => [...new Set(list.map((o) => o.email))];
  const [seenNow, seenPrev] = await Promise.all([
    customersBefore(emailsOf(current), range.from),
    customersBefore(emailsOf(previous), range.prevFrom),
  ]);

  const now = summarize(current, seenNow);
  const prev = summarize(previous, seenPrev);

  // Sales over time.
  const buckets = makeBuckets(range.from, range.days);
  const sales = current.filter((o) => o.status !== "CANCELLED");
  for (const o of sales) {
    const t = o.createdAt.getTime();
    const b = buckets.find((x) => t >= x.start && t < x.end);
    if (b) {
      b.cents += o.totalCents;
      b.orders += 1;
    }
  }

  // Breakdowns (sales only).
  const products = new Map<string, Row>();
  const categories = new Map<string, Row>();
  const cities = new Map<string, Row>();
  const provinces = new Map<string, Row>();
  const payments = new Map<string, Row>();
  const coupons = new Map<string, Row>();
  const autoDiscounts = new Map<string, Row>();
  const channels = new Map<string, Row>();
  const campaigns = new Map<string, Row>();
  for (const o of sales) {
    const channel = channelOf(o);
    add(channels, channel, channel, o.totalCents);
    if (o.utmCampaign) add(campaigns, o.utmCampaign.toLowerCase(), o.utmCampaign, o.totalCents);
    if (o.autoDiscountName && o.autoDiscountCents > 0) add(autoDiscounts, o.autoDiscountName, o.autoDiscountName, o.totalCents, 1, o.autoDiscountCents);
    const city = o.city.trim();
    if (city) add(cities, city.toLowerCase(), titleCase(city), o.totalCents);
    add(provinces, o.province?.trim() || "Not given", o.province?.trim() || "Not given", o.totalCents);
    add(payments, o.paymentMethod, o.paymentMethod, o.totalCents);
    if (o.couponCode) add(coupons, o.couponCode, o.couponCode, o.totalCents, 1, o.discountCents - o.autoDiscountCents);
    for (const i of o.items) {
      const cents = i.priceCents * i.quantity;
      add(products, i.productId ?? i.name, i.product?.name ?? i.name, cents, i.quantity);
      const cat = i.product?.category || "Other";
      add(categories, cat, cat, cents, i.quantity);
    }
  }
  const statuses = new Map<string, number>();
  for (const o of current) statuses.set(o.status, (statuses.get(o.status) ?? 0) + 1);

  return {
    range,
    kpis: {
      sales: { value: now.salesCents, change: pctChange(now.salesCents, prev.salesCents) },
      orders: { value: now.orders, change: pctChange(now.orders, prev.orders) },
      aov: { value: now.aovCents, change: pctChange(now.aovCents, prev.aovCents) },
      units: { value: now.units, change: pctChange(now.units, prev.units) },
      discounts: { value: now.discountCents, change: pctChange(now.discountCents, prev.discountCents) },
      customers: { value: now.customers, change: pctChange(now.customers, prev.customers) },
      // Rates compare in percentage points.
      returningRate: { value: now.returningRate, change: prev.customers ? Math.round((now.returningRate - prev.returningRate) * 10) / 10 : null },
      cancelRate: { value: now.cancelRate, change: previous.length ? Math.round((now.cancelRate - prev.cancelRate) * 10) / 10 : null },
    },
    returning: now.returning,
    series: buckets.map(({ label, tip, cents, orders }) => ({ label, tip, cents, orders })),
    products: rank(products, 10),
    categories: rank(categories),
    cities: rank(cities),
    provinces: rank(provinces),
    payments: rank(payments),
    coupons: rank(coupons),
    autoDiscounts: rank(autoDiscounts),
    channels: rank(channels, 10),
    campaigns: rank(campaigns, 10),
    statuses: [...statuses].map(([status, count]) => ({ status, count })).sort((a, b) => b.count - a.count),
    totalOrders: current.length,
  };
}

export type Analytics = Awaited<ReturnType<typeof getAnalytics>>;
