// Small helpers shared by the back office (no React, safe on server + client).
import { site } from "./site";
import { formatOrderNumber, formatPrice } from "./format";

/**
 * Pakistani phone → WhatsApp number (digits, country code first):
 * "0300 1234567" / "+92 300 1234567" / "3001234567" → "923001234567".
 * Returns null when it doesn't look like a usable number.
 */
export function waNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0092")) d = d.slice(2);
  if (d.startsWith("0") && d.length === 11) d = `92${d.slice(1)}`;
  else if (d.startsWith("3") && d.length === 10) d = `92${d}`;
  return d.length >= 11 && d.length <= 15 ? d : null;
}

export function waLink(phone: string | null | undefined, text?: string): string | null {
  const n = waNumber(phone);
  if (!n) return null;
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/**
 * The message staff send from their own WhatsApp to confirm a COD order
 * (the "Confirm on WhatsApp" link; the automatic version is in whatsapp.ts).
 */
export function orderConfirmMessage(order: {
  orderNumber: number;
  shippingName: string;
  totalCents: number;
  paymentMethod: string;
  addressLine1: string;
  city: string;
  items?: { name: string; quantity: number }[];
  /** Private order page (orderLink), when the caller has it. */
  link?: string;
}): string {
  const first = order.shippingName.split(" ")[0] || "";
  const pay = order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod;
  return [
    `Assalam o Alaikum ${first}! Thank you for your ${site.name} order ${formatOrderNumber(order.orderNumber)}.`,
    ...(order.items?.length ? ["", ...order.items.map((i) => `• ${i.name} × ${i.quantity}`), ""] : []),
    `Total: ${formatPrice(order.totalCents)} (${pay})`,
    `Delivery to: ${order.addressLine1}, ${order.city}`,
    ...(order.link ? [`Order details: ${order.link}`] : []),
    "",
    `Please reply YES to confirm and we'll pack it, or NO to cancel.`,
  ].join("\n");
}

/** The tracking message staff can send from their own WhatsApp. */
export function orderShippedMessage(order: {
  orderNumber: number;
  shippingName: string;
  totalCents: number;
  paymentMethod: string;
  courierName: string | null;
  trackingNumber: string | null;
  link?: string;
}): string {
  const first = order.shippingName.split(" ")[0] || "";
  return [
    `Assalam o Alaikum ${first}! Your ${site.name} order ${formatOrderNumber(order.orderNumber)} is on its way 📦`,
    `Courier: ${order.courierName ?? "-"}`,
    ...(order.trackingNumber ? [`Tracking number: ${order.trackingNumber}`] : []),
    ...(order.link ? [`Track it here: ${order.link}`] : []),
    order.paymentMethod === "COD" ? `Please keep ${formatPrice(order.totalCents)} ready for the rider.` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

// ---- CSV ----

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = value instanceof Date ? value.toISOString() : String(value);
  // Neutralise spreadsheet formulas (CSV injection) and quote when needed.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(header: string[], rows: unknown[][]): string {
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export function csvResponse(filename: string, csv: string): Response {
  // BOM so Excel opens UTF-8 (Urdu names, "Rs") correctly.
  return new Response(`${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export const rupees = (cents: number) => Math.round(cents / 100);

// ---- Date ranges (analytics, reports) ----

export const RANGES = [
  { key: "7", label: "Last 7 days", days: 7 },
  { key: "30", label: "Last 30 days", days: 30 },
  { key: "90", label: "Last 90 days", days: 90 },
  { key: "365", label: "Last 12 months", days: 365 },
] as const;

export type RangeKey = (typeof RANGES)[number]["key"];

// Reports follow the Pakistan calendar day (UTC+5, no DST) whatever the
// server's timezone is (Vercel runs in UTC).
export const PKT_OFFSET = 5 * 60 * 60 * 1000;
export const DAY = 24 * 60 * 60 * 1000;

/** Midnight (Pakistan time) of the day `date` falls in, as a real instant. */
export function pkDayStart(date: Date | number): Date {
  const t = (typeof date === "number" ? date : date.getTime()) + PKT_OFFSET;
  return new Date(t - (((t % DAY) + DAY) % DAY) - PKT_OFFSET);
}

export function parseRange(value: string | string[] | undefined) {
  const range = RANGES.find((r) => r.key === value) ?? RANGES[1];
  const from = new Date(pkDayStart(Date.now()).getTime() - (range.days - 1) * DAY);
  const prevFrom = new Date(from.getTime() - range.days * DAY);
  return { ...range, from, prevFrom };
}

/** % change vs the previous period; null when there's nothing to compare against. */
export function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

// ---- Order status ----

export const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-900",
  CONFIRMED: "bg-sky-100 text-sky-900",
  PAID: "bg-emerald-100 text-emerald-900",
  SHIPPED: "bg-violet-100 text-violet-900",
  DELIVERED: "bg-ink/10 text-ink",
  CANCELLED: "bg-wine/10 text-wine",
};

export const NEEDS_ACTION = ["PENDING", "CONFIRMED", "PAID"];

/** Statuses that count as sales (everything except cancelled). */
export const notCancelled = { status: { not: "CANCELLED" } };

/** Order.tags (JSON) as a clean string list. */
export const tagsOf = (json: unknown): string[] => (Array.isArray(json) ? json.filter((t): t is string => typeof t === "string") : []);