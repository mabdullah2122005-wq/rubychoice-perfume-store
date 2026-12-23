// Server-side queries shared by back-office pages and their CSV exports.
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { parseOrderNumber } from "./format";
import { NEEDS_ACTION, RANGES, notCancelled, parseRange } from "./admin-utils";

export type SearchParams = Record<string, string | string[] | undefined>;

export const param = (p: SearchParams, key: string): string | undefined => {
  const v = p[key];
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
};

export function pageParam(p: SearchParams): number {
  const n = Number(param(p, "page"));
  return Number.isInteger(n) && n > 0 ? n : 1;
}

// ---- Orders ----

/**
 * Filters for the orders list + export. A search looks across every status
 * unless a status tab was picked explicitly.
 */
export function ordersFilter(p: SearchParams) {
  const q = param(p, "q");
  const tag = param(p, "tag")?.trim().toLowerCase().slice(0, 30) || undefined;
  const status = param(p, "status") ?? (q || tag ? "all" : "action");
  const pay = param(p, "pay");

  const and: Prisma.OrderWhereInput[] = [];
  if (status === "action") and.push({ status: { in: NEEDS_ACTION } });
  else if (status !== "all") and.push({ status });
  if (pay) and.push({ paymentMethod: pay });
  if (tag) and.push({ tags: { array_contains: [tag] } });
  const range = param(p, "range");
  if (range && RANGES.some((r) => r.key === range)) and.push({ createdAt: { gte: parseRange(range).from } });
  if (q) {
    const or: Prisma.OrderWhereInput[] = [
      { email: { contains: q, mode: "insensitive" } },
      { shippingName: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
      // Stock code of a piece in the order ("BR012", "BR012-BLK-34B").
      ...(/^[a-z]{2}\d{3}/i.test(q) ? [{ items: { some: { sku: { startsWith: q.toUpperCase() } } } }] : []),
      { trackingNumber: { contains: q.trim(), mode: "insensitive" } },
    ];
    const digits = q.replace(/[\s-]/g, "");
    // Phones are stored as typed ("0300-1234567", "+92 300 1234567"): the
    // last 7 digits are contiguous in the common formats.
    if (/^\+?\d{4,}$/.test(digits)) or.push({ phone: { contains: digits.slice(-7) } });
    // "RC-482917", "#482917", "482917" (parseOrderNumber checks the check digit).
    if (/^(rc-?|#)?\d{1,9}$/i.test(q)) {
      const n = parseOrderNumber(q);
      if (n) or.push({ orderNumber: n });
    }
    and.push({ OR: or });
  }
  return { q, tag, status, pay, where: (and.length ? { AND: and } : {}) as Prisma.OrderWhereInput };
}

// ---- Customers (everyone who ordered, plus registered accounts) ----

export type CustomerRow = {
  email: string;
  name: string;
  phone: string;
  city: string;
  province: string;
  orders: number;
  spentCents: number;
  firstOrder: Date | null;
  lastOrder: Date | null;
  registered: boolean;
  subscribed: boolean;
};

export async function getCustomers(): Promise<CustomerRow[]> {
  const [allGroups, salesGroups, latest, users, subs] = await Promise.all([
    db.order.groupBy({
      by: ["email"],
      _count: { _all: true },
      _min: { createdAt: true },
      _max: { createdAt: true },
    }),
    db.order.groupBy({ by: ["email"], where: notCancelled, _sum: { totalCents: true } }),
    // Most recent order per email → current name, phone and city.
    db.order.findMany({
      distinct: ["email"],
      orderBy: [{ email: "asc" }, { createdAt: "desc" }],
      select: { email: true, shippingName: true, phone: true, city: true, province: true },
    }),
    db.user.findMany({ where: { role: "CUSTOMER" }, select: { email: true, name: true, createdAt: true } }),
    db.newsletterSubscriber.findMany({ select: { email: true } }),
  ]);

  const spent = new Map<string, number>();
  for (const g of salesGroups) {
    const key = g.email.toLowerCase();
    spent.set(key, (spent.get(key) ?? 0) + (g._sum.totalCents ?? 0));
  }
  const info = new Map(latest.map((o) => [o.email.toLowerCase(), o]));
  const subscribed = new Set(subs.map((s) => s.email.toLowerCase()));
  const accounts = new Map(users.map((u) => [u.email.toLowerCase(), u]));

  const rows = new Map<string, CustomerRow>();
  for (const g of allGroups) {
    const key = g.email.toLowerCase();
    const o = info.get(key);
    const prev = rows.get(key);
    const first = g._min.createdAt;
    const last = g._max.createdAt;
    rows.set(key, {
      email: key,
      name: o?.shippingName || accounts.get(key)?.name || "",
      phone: o?.phone ?? "",
      city: o?.city ?? "",
      province: o?.province ?? "",
      orders: (prev?.orders ?? 0) + g._count._all,
      spentCents: spent.get(key) ?? 0,
      firstOrder: prev?.firstOrder && first && prev.firstOrder < first ? prev.firstOrder : first,
      lastOrder: prev?.lastOrder && last && prev.lastOrder > last ? prev.lastOrder : last,
      registered: accounts.has(key),
      subscribed: subscribed.has(key),
    });
  }
  for (const [key, u] of accounts) {
    if (rows.has(key)) continue;
    rows.set(key, {
      email: key,
      name: u.name,
      phone: "",
      city: "",
      province: "",
      orders: 0,
      spentCents: 0,
      firstOrder: null,
      lastOrder: null,
      registered: true,
      subscribed: subscribed.has(key),
    });
  }
  return [...rows.values()];
}

export const CUSTOMER_SEGMENTS = [
  { key: "all", label: "All" },
  { key: "repeat", label: "Repeat buyers" },
  { key: "once", label: "One order" },
  { key: "lapsed", label: "Lapsed 60d+" },
  { key: "none", label: "No orders yet" },
  { key: "subscribed", label: "Subscribers" },
] as const;

export function filterCustomers(rows: CustomerRow[], p: SearchParams) {
  const q = param(p, "q")?.toLowerCase();
  const segment = param(p, "segment") ?? "all";
  const sort = param(p, "sort") ?? "recent";
  const lapsedBefore = Date.now() - 60 * 24 * 60 * 60 * 1000;

  let list = rows.filter((c) => {
    if (segment === "repeat" && c.orders < 2) return false;
    if (segment === "once" && c.orders !== 1) return false;
    if (segment === "none" && c.orders !== 0) return false;
    if (segment === "subscribed" && !c.subscribed) return false;
    if (segment === "lapsed" && !(c.lastOrder && c.lastOrder.getTime() < lapsedBefore)) return false;
    if (!q) return true;
    const digits = q.replace(/\D/g, "");
    return (
      c.email.includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      (digits.length >= 4 && c.phone.replace(/\D/g, "").includes(digits.replace(/^92/, "")))
    );
  });

  const time = (d: Date | null) => (d ? d.getTime() : 0);
  list = list.sort((a, b) => {
    if (sort === "spent") return b.spentCents - a.spentCents;
    if (sort === "orders") return b.orders - a.orders || b.spentCents - a.spentCents;
    if (sort === "name") return (a.name || a.email).localeCompare(b.name || b.email);
    return time(b.lastOrder) - time(a.lastOrder);
  });
  return { q, segment, sort, list };
}

// ---- Inventory ----

/** Units sold per product since `from` (cancelled orders excluded). */
export async function unitsSoldSince(from: Date): Promise<Map<string, number>> {
  const groups = await db.orderItem.groupBy({
    by: ["productId"],
    where: { productId: { not: null }, order: { ...notCancelled, createdAt: { gte: from } } },
    _sum: { quantity: true },
  });
  return new Map(groups.filter((g) => g.productId).map((g) => [g.productId as string, g._sum.quantity ?? 0]));
}

/** Customers waiting for a back-in-stock email, per product. */
export async function waitingByProduct(): Promise<Map<string, number>> {
  const groups = await db.stockNotification.groupBy({
    by: ["productId"],
    where: { notifiedAt: null },
    _count: { _all: true },
  });
  return new Map(groups.map((g) => [g.productId, g._count._all]));
}
