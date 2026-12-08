// Finance helpers that are safe in the browser too: labels, Pakistan-time
// months and days, and splitting money between partners by share.
import {
  DOCUMENT_KIND_KEYS,
  EXPENSE_CATEGORY_KEYS,
  INCOME_CATEGORY_KEYS,
  PAYMENT_METHOD_KEYS,
} from "./validation";

export type ExpenseCategory = (typeof EXPENSE_CATEGORY_KEYS)[number];
export type IncomeCategory = (typeof INCOME_CATEGORY_KEYS)[number];
export type PaymentMethodKey = (typeof PAYMENT_METHOD_KEYS)[number];
export type DocumentKind = (typeof DOCUMENT_KIND_KEYS)[number];

export const EXPENSE_CATEGORIES: Record<ExpenseCategory, { label: string; hint: string }> = {
  STOCK: { label: "Stock purchases", hint: "Buying products to sell" },
  PACKAGING: { label: "Packaging", hint: "Boxes, bags, tissue, labels" },
  DELIVERY: { label: "Delivery & courier", hint: "TCS / Leopards charges, COD fees" },
  ADS: { label: "Ads & marketing", hint: "Meta, TikTok, Google, influencers" },
  CONTENT: { label: "Photos & content", hint: "Photoshoots, models, editing" },
  WEBSITE: { label: "Website & software", hint: "Domain, hosting, apps, subscriptions" },
  SALARIES: { label: "Salaries & wages", hint: "Staff pay (partner payouts are withdrawals)" },
  RENT: { label: "Rent & utilities", hint: "Office or storage rent, electricity, internet" },
  FEES: { label: "Bank & payment fees", hint: "Card, PayFast and bank charges" },
  REFUNDS: { label: "Refunds & returns", hint: "Money given back to customers" },
  TAX: { label: "Taxes & government fees", hint: "FBR, sales tax, registrations" },
  EQUIPMENT: { label: "Equipment", hint: "Phones, printers, furniture" },
  TRAVEL: { label: "Travel & transport", hint: "Fuel, rides, market trips" },
  OFFICE: { label: "Office & supplies", hint: "Stationery and small items" },
  OTHER: { label: "Other expenses", hint: "Anything else" },
};

export const INCOME_CATEGORIES: Record<IncomeCategory, { label: string; hint: string }> = {
  OFFLINE_SALE: { label: "Offline / WhatsApp sale", hint: "Sales not placed on the website" },
  WHOLESALE: { label: "Wholesale", hint: "Bulk sales to shops" },
  REFUND_RECEIVED: { label: "Refund received", hint: "Money back from a supplier or service" },
  OTHER_INCOME: { label: "Other income", hint: "Anything else that came in" },
};

export const PAYMENT_METHODS: Record<PaymentMethodKey, string> = {
  CASH: "Cash",
  BANK: "Bank transfer",
  JAZZCASH: "JazzCash",
  EASYPAISA: "Easypaisa",
  CARD: "Card",
  OTHER: "Other",
};

export const DOCUMENT_KINDS: Record<DocumentKind, string> = {
  AGREEMENT: "Agreement / contract",
  INVOICE: "Supplier invoice",
  RECEIPT: "Receipt",
  BANK: "Bank statement",
  TAX: "Tax / FBR",
  LICENCE: "Licence / registration",
  REPORT: "Report",
  OTHER: "Other",
};

export function categoryLabel(type: string, key: string): string {
  const table: Record<string, { label: string }> = type === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return table[key]?.label ?? key;
}

// ---- Pakistan time (UTC+5, no daylight saving) ----
const PKT_MS = 5 * 60 * 60 * 1000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const pad = (n: number) => String(n).padStart(2, "0");

/** "2026-12" for the Pakistan-time month a moment falls in. */
export function monthKeyOf(d: Date): string {
  const p = new Date(d.getTime() + PKT_MS);
  return `${p.getUTCFullYear()}-${pad(p.getUTCMonth() + 1)}`;
}

/** "2026-12-08" for the Pakistan-time day a moment falls in. */
export function dayKeyOf(d: Date): string {
  const p = new Date(d.getTime() + PKT_MS);
  return `${p.getUTCFullYear()}-${pad(p.getUTCMonth() + 1)}-${pad(p.getUTCDate())}`;
}

export function isMonthKey(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}

/** [start, end) of a Pakistan-time month, as UTC instants. */
export function monthRange(key: string): { start: Date; end: Date } {
  const [y, m] = key.split("-").map(Number);
  return {
    start: new Date(Date.UTC(y, m - 1, 1) - PKT_MS),
    end: new Date(Date.UTC(y, m, 1) - PKT_MS),
  };
}

/** [start, end) of a Pakistan-time day. */
export function dayRange(day: string): { start: Date; end: Date } {
  const [y, m, d] = day.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d) - PKT_MS);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export function shiftMonth(key: string, by: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

export function shiftDay(day: string, by: number): string {
  const { start } = dayRange(day);
  return dayKeyOf(new Date(start.getTime() + by * 24 * 60 * 60 * 1000));
}

/** Every month from `from` to `to`, inclusive. */
export function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let k = from; k <= to && out.length < 600; k = shiftMonth(k, 1)) out.push(k);
  return out;
}

export function monthLabel(key: string, short = false): string {
  const [y, m] = key.split("-").map(Number);
  const name = MONTHS[m - 1] ?? "";
  return `${short ? name.slice(0, 3) : name} ${y}`;
}

/** A form's "2026-12-08" stored as midday Pakistan time (never slips a day). */
export function dayToDate(day: string): Date {
  return new Date(`${day}T12:00:00+05:00`);
}

// ---- Partner shares ----
export type ShareHolder = { id: string; shareBps: number };

export const formatShare = (bps: number) => `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 2)}%`;

/**
 * Splits `total` paisa between holders by share, exactly: the parts always
 * add up to the total (leftover paisa go to the largest remainders). Shares
 * are used in proportion, so they needn't total 100%.
 */
export function splitCents(total: number, holders: ShareHolder[]): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(holders.map((h) => [h.id, 0]));
  const sum = holders.reduce((s, h) => s + Math.max(0, h.shareBps), 0);
  if (sum <= 0 || total === 0) return out;
  const sign = total < 0 ? -1 : 1;
  const abs = Math.abs(Math.round(total));
  const parts = holders.map((h, i) => {
    const num = abs * Math.max(0, h.shareBps);
    return { id: h.id, i, base: Math.floor(num / sum), rem: num % sum };
  });
  let left = abs - parts.reduce((s, p) => s + p.base, 0);
  for (const p of [...parts].sort((a, b) => b.rem - a.rem || a.i - b.i)) {
    if (left <= 0) break;
    p.base += 1;
    left -= 1;
  }
  for (const p of parts) out[p.id] = sign * p.base;
  return out;
}

/** Equal shares in basis points that total exactly 10000 (e.g. 3334/3333/3333). */
export function equalShares(count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(10_000 / count);
  return Array.from({ length: count }, (_, i) => base + (i < 10_000 - base * count ? 1 : 0));
}
