// Business activity: every order, money movement and store change is
// recorded here. It feeds the admin bell and /admin/activity, and emails the
// partners (Partner email preferences): instant emails for important events,
// plus a morning summary of everything from the day before.
// recordActivity() never throws — call it inside after().
import { db } from "./db";
import { site } from "./site";
import { esc, sendEmail } from "./email";
import { formatOrderNumber, formatPrice } from "./format";
import { dayKeyOf, dayRange, shiftDay } from "./finance-shared";
import { SALE_STATUSES } from "./finance";
import type { BackOfficeUser } from "./staff";

export type ActivityArea =
  | "orders"
  | "products"
  | "finance"
  | "discounts"
  | "marketing"
  | "reviews"
  | "inbox"
  | "customers"
  | "general";
/** Which partner email preference an event belongs to. */
export type NotifyGroup = "orders" | "money" | "store";

export type ActivityInput = {
  area: ActivityArea;
  kind: string;
  title: string;
  body?: string;
  href?: string;
  /** Who did it (email/name); empty for customers and the system. */
  actor?: string;
  notify?: NotifyGroup;
  /** Daily summary only — never an instant email (e.g. "order shipped"). */
  quiet?: boolean;
};

const PAYMENT_LABELS: Record<string, string> = { COD: "cash on delivery", BANK: "bank transfer", CARD: "card" };

const groupFilter = (g: NotifyGroup) =>
  g === "orders" ? { emailOrders: true } : g === "money" ? { emailMoney: true } : { emailStore: true };

/** How a back-office user is named in the feed and emails. */
export const actorOf = (user: { name: string; email: string }) => user.name?.trim() || user.email;

const ALL_AREAS: ActivityArea[] = ["orders", "products", "finance", "discounts", "marketing", "reviews", "inbox", "customers", "general"];

/**
 * Areas whose activity a back-office user may see in the bell and feed:
 * the owner and every active partner see everything (they own the
 * business); other staff see their own areas plus "general".
 */
export async function visibleAreas(user: BackOfficeUser): Promise<string[]> {
  if (user.isOwner) return ALL_AREAS;
  const partner = await db.partner.findFirst({ where: { email: user.email.toLowerCase(), active: true }, select: { id: true } });
  return partner ? ALL_AREAS : [...user.areas, "general"];
}

export async function recordActivity(ev: ActivityInput): Promise<void> {
  try {
    await db.activityEvent.create({
      data: {
        area: ev.area,
        kind: ev.kind,
        title: ev.title.slice(0, 200),
        body: (ev.body ?? "").slice(0, 2000),
        href: ev.href ?? "",
        actor: ev.actor ?? "",
        notify: ev.notify ?? "",
        quiet: Boolean(ev.quiet),
      },
    });
    if (!ev.notify || ev.quiet) return;
    const partners = await db.partner.findMany({ where: { active: true, ...groupFilter(ev.notify) }, select: { email: true } });
    if (partners.length === 0) return;
    await sendEmail({
      to: partners.map((p) => p.email),
      subject: `${ev.title} · ${site.name}`,
      html: internalShell(
        esc(ev.title),
        `${ev.body ? `<p style="font-size:14px;line-height:1.7;margin:0 0 14px;">${esc(ev.body).replace(/\n/g, "<br/>")}</p>` : ""}
         ${ev.actor ? `<p style="font-size:12px;color:#6f6f6a;margin:0 0 14px;">By ${esc(ev.actor)}</p>` : ""}
         ${ev.href ? button(`${site.url}${ev.href}`, "Open in admin") : ""}`
      ),
    });
  } catch (error) {
    console.error("recordActivity failed:", error);
  }
}

/** New order (or an online payment) — called from dispatchOrderEmails. */
export async function recordOrderArrived(
  kind: string,
  order: {
    id: string;
    orderNumber: number;
    totalCents: number;
    paymentMethod: string;
    shippingName: string;
    city: string;
    items: { name: string; quantity: number; productId: string | null }[];
  }
): Promise<void> {
  const paidOnline = kind === "paid";
  await recordActivity({
    area: "orders",
    kind: paidOnline ? "ORDER_PAID" : "ORDER_NEW",
    notify: "orders",
    title: `New order ${formatOrderNumber(order.orderNumber)} · ${formatPrice(order.totalCents)} (${
      paidOnline ? "paid online" : PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod
    })`,
    body: `${order.shippingName}, ${order.city}\n${order.items.map((i) => `${i.name} × ${i.quantity}`).join("\n")}`,
    href: `/admin/orders/${order.id}`,
  });

  // Stock alerts for anything this order used up.
  const ids = order.items.map((i) => i.productId).filter((id): id is string => Boolean(id));
  if (ids.length === 0) return;
  const low = await db.product.findMany({ where: { id: { in: ids }, stock: { lte: 3 } }, select: { name: true, stock: true } });
  if (low.length === 0) return;
  const left = (p: { stock: number }) => (p.stock <= 0 ? "sold out" : `${p.stock} left`);
  await recordActivity({
    area: "products",
    kind: "STOCK_LOW",
    notify: "store",
    title: low.length === 1 ? `Running low: ${low[0].name} (${left(low[0])})` : `${low.length} products running low`,
    body: low.map((p) => `${p.name}: ${left(p)}`).join("\n"),
    href: "/admin/inventory",
  });
}

// ---- emails for partners (not customer-facing) ----
export function button(href: string, label: string): string {
  return `<p style="margin:18px 0 0;"><a href="${esc(href)}" style="display:inline-block;background:#7a1f33;color:#ffffff;text-decoration:none;padding:11px 24px;border-radius:999px;font-size:13px;">${esc(label)}</a></p>`;
}

export function internalShell(heading: string, bodyHtml: string): string {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f6f3ee;font-family:Arial,Helvetica,sans-serif;color:#1c1517;">
  <div style="max-width:620px;margin:0 auto;padding:28px 16px;">
    <p style="letter-spacing:5px;font-size:15px;margin:0 0 2px;font-family:Georgia,serif;">${esc(site.name.toUpperCase())}</p>
    <p style="letter-spacing:2px;font-size:10px;color:#6f6f6a;text-transform:uppercase;margin:0 0 18px;">Business update · partners only</p>
    <div style="background:#ffffff;border:1px solid #e7e1d8;border-radius:12px;padding:24px 22px;">
      <h1 style="font-size:19px;font-weight:bold;margin:0 0 14px;line-height:1.35;">${heading}</h1>
      ${bodyHtml}
    </div>
    <p style="font-size:11px;color:#8a8480;margin:16px 0 0;line-height:1.6;">You get this because you're a partner in ${esc(site.name)}.
      Change which emails you receive in <a href="${site.url}/admin/finance/partners" style="color:#6f6f6a;">Admin → Partners</a>.</p>
  </div></body></html>`;
}

/**
 * Morning email to partners who want it: yesterday's numbers and every event.
 * Runs from the daily cron; sends at most once per day (claimed atomically).
 */
export async function sendDailySummary(now = new Date()): Promise<{ sent: boolean; reason?: string; to?: string[] }> {
  const today = dayKeyOf(now);
  await db.financeSettings.upsert({ where: { id: "main" }, update: {}, create: { id: "main" } });
  const claim = await db.financeSettings.updateMany({
    where: { id: "main", OR: [{ lastDigestAt: null }, { lastDigestAt: { lt: dayRange(today).start } }] },
    data: { lastDigestAt: now },
  });
  if (claim.count === 0) return { sent: false, reason: "already sent today" };

  const partners = await db.partner.findMany({ where: { active: true, dailySummary: true }, select: { email: true } });
  if (partners.length === 0) return { sent: false, reason: "no partner wants the daily summary" };

  const day = shiftDay(today, -1);
  const { start, end } = dayRange(day);
  const [events, orders, expenses, income] = await Promise.all([
    db.activityEvent.findMany({ where: { createdAt: { gte: start, lt: end } }, orderBy: { createdAt: "asc" }, take: 120 }),
    db.order.findMany({ where: { createdAt: { gte: start, lt: end } }, select: { status: true, totalCents: true } }),
    db.financeEntry.aggregate({ where: { type: "EXPENSE", date: { gte: start, lt: end } }, _sum: { amountCents: true }, _count: { _all: true } }),
    db.financeEntry.aggregate({ where: { type: "INCOME", date: { gte: start, lt: end } }, _sum: { amountCents: true } }),
  ]);
  if (events.length === 0 && orders.length === 0 && (expenses._count._all ?? 0) === 0) {
    return { sent: false, reason: "nothing happened yesterday" };
  }

  const sales = orders.filter((o) => SALE_STATUSES.includes(o.status) || o.status === "PENDING");
  const salesCents = sales.reduce((s, o) => s + o.totalCents, 0);
  const stat = (label: string, value: string) =>
    `<td style="padding:10px 12px;border:1px solid #eee7dd;border-radius:8px;"><div style="font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#6f6f6a;">${label}</div><div style="font-size:17px;font-weight:bold;margin-top:4px;">${value}</div></td>`;
  const pkTime = (d: Date) =>
    new Intl.DateTimeFormat("en-PK", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" }).format(d);
  const list = events
    .map(
      (e) => `<tr>
        <td style="padding:7px 8px 7px 0;font-size:11px;color:#8a8480;white-space:nowrap;vertical-align:top;">${pkTime(e.createdAt)}</td>
        <td style="padding:7px 0;font-size:13px;border-bottom:1px solid #f1ece4;">${esc(e.title)}${e.actor ? `<span style="color:#8a8480;"> · ${esc(e.actor)}</span>` : ""}</td>
      </tr>`
    )
    .join("");

  const html = internalShell(
    `Yesterday at ${esc(site.name)}`,
    `<table style="width:100%;border-collapse:separate;border-spacing:6px;margin:0 -6px 12px;"><tr>
       ${stat("Orders", String(sales.length))}
       ${stat("Sales", formatPrice(salesCents))}
       ${stat("Expenses", formatPrice(expenses._sum.amountCents ?? 0))}
       ${stat("Other income", formatPrice(income._sum.amountCents ?? 0))}
     </tr></table>
     ${list ? `<p style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#6f6f6a;margin:16px 0 6px;">Everything that happened</p><table style="width:100%;border-collapse:collapse;">${list}</table>` : ""}
     ${button(`${site.url}/admin/activity`, "Open the activity feed")}`
  );
  const to = partners.map((p) => p.email);
  await sendEmail({ to, subject: `Daily summary for ${day} · ${site.name}`, html });
  return { sent: true, to };
}
