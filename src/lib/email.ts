import { db } from "./db";
import { site } from "./site";
import { formatPrice, formatOrderNumber, estimatedDelivery } from "./format";
import { variantLabel } from "./catalog";
import { orderLink } from "./order-link";
import { findCourier, courierTrackingUrl } from "./couriers";
import { whatsappConfigured } from "./whatsapp-config";

// Transactional email via Resend's REST API (no SDK needed).
// Without RESEND_API_KEY the send becomes a console log, so development and
// unconfigured deployments never break — checkout must not depend on email.
//
// Order emails, in the order a customer gets them:
//   placed     full order details (COD: "tap Confirm order"; bank: transfer details)
//   confirmed  the customer (WhatsApp) or staff confirmed it — full details again
//   paid       online/bank payment received
//   shipped    courier + tracking number + "Track your parcel"
//   tracking   the tracking number was added or changed after shipping
//   delivered  thank you + exchange policy + review
//   cancelled  the order was cancelled

export type EmailOrderItem = {
  name: string;
  quantity: number;
  priceCents: number;
  image?: string;
  size?: string;
  color?: string;
};

export type EmailOrder = {
  id: string;
  orderNumber: number;
  email: string;
  phone?: string;
  shippingName: string;
  paymentMethod: string;
  totalCents: number;
  shippingCents: number;
  discountCents: number;
  couponCode: string | null;
  autoDiscountName?: string | null;
  autoDiscountCents?: number;
  addressLine1?: string;
  addressLine2?: string | null;
  city: string;
  province?: string | null;
  postalCode?: string;
  createdAt?: Date | string;
  courierName?: string | null;
  trackingNumber?: string | null;
  /** Private "view your order" page (signed link). */
  link?: string;
  items: EmailOrderItem[];
};

export type OrderEmailKind = "placed" | "confirmed" | "paid" | "shipped" | "tracking" | "delivered" | "cancelled";

export const esc = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function fromAddress(): string {
  return process.env.EMAIL_FROM || `${site.name} <onboarding@resend.dev>`;
}

/** True when Resend accepted the email. */
async function deliver(to: string, subject: string, html: string): Promise<boolean> {
  return sendEmail({ to: [to], subject, html });
}

/**
 * One email to one or more people (e.g. all partners), optionally with file
 * attachments (`content` = base64). True when Resend accepted it.
 */
export async function sendEmail(opts: {
  to: string[];
  subject: string;
  html: string;
  attachments?: { filename: string; content: string }[];
}): Promise<boolean> {
  const to = [...new Set(opts.to.filter(Boolean))].slice(0, 50);
  if (to.length === 0) return false;
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`[email dev-log] to=${to.join(",")} subject="${opts.subject}" (RESEND_API_KEY not set — not sent)`);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: fromAddress(),
      to,
      subject: opts.subject,
      html: opts.html,
      ...(opts.attachments?.length ? { attachments: opts.attachments } : {}),
    }),
  });
  if (!res.ok) {
    console.error("email send failed:", res.status, await res.text().catch(() => ""));
  }
  return res.ok;
}

// ---- Look ------------------------------------------------------------------
// Email clients ignore most CSS: tables + inline styles only. Colours are the
// website's (ivory, ink, claret, champagne).
const C = {
  page: "#fbf8f3",
  card: "#ffffff",
  ink: "#1c1517",
  soft: "#675b5d",
  line: "#ece3d8",
  claret: "#7a1f33",
  tint: "#f6efe7",
};
const SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif";
const SERIF = "Didot,'Bodoni 72',Georgia,'Times New Roman',serif";
const host = site.url.replace(/^https?:\/\//, "");

/** Page frame shared by every customer email (also used by newsletters). */
export function shell(heading: string, bodyHtml: string, preheader = ""): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;padding:0;background:${C.page};font-family:${SANS};color:${C.ink};">
  ${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>` : ""}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page};">
    <tr><td align="center" style="padding:28px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
        <tr><td align="center" style="padding:0 0 22px;">
          <a href="${site.url}" style="text-decoration:none;color:${C.ink};">
            <span style="font-family:${SERIF};font-size:24px;letter-spacing:7px;">${esc(site.name.toUpperCase())}</span>
          </a>
          <div style="font-size:10px;letter-spacing:3px;color:${C.claret};text-transform:uppercase;margin-top:6px;">Lingerie · Pakistan</div>
        </td></tr>
        <tr><td style="background:${C.card};border:1px solid ${C.line};padding:30px 26px;">
          <h1 style="font-family:${SANS};font-size:22px;line-height:1.35;font-weight:600;margin:0 0 14px;color:${C.ink};">${heading}</h1>
          ${bodyHtml}
        </td></tr>
        <tr><td align="center" style="padding:22px 10px 0;font-size:12px;line-height:1.7;color:${C.soft};">
          Questions? WhatsApp us at <a href="https://wa.me/${site.whatsapp.number}" style="color:${C.claret};">${site.whatsapp.display}</a><br/>
          Cash on Delivery · ${site.exchangeDays}-day size exchange · Free delivery over ${formatPrice(site.freeShippingThresholdCents)}<br/>
          <a href="${site.url}" style="color:${C.soft};">${host}</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

const p = (html: string, extra = "") =>
  `<p style="font-size:14px;line-height:1.65;margin:0 0 14px;color:${C.ink};${extra}">${html}</p>`;

function button(href: string, label: string, primary = true): string {
  return `<a href="${esc(href)}" style="display:inline-block;margin:4px 6px 4px 0;padding:12px 22px;font-size:13px;font-weight:600;letter-spacing:.4px;text-decoration:none;${
    primary ? `background:${C.claret};color:#ffffff;border:1px solid ${C.claret};` : `background:#ffffff;color:${C.ink};border:1px solid ${C.ink};`
  }">${label}</a>`;
}

function box(html: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;"><tr><td style="background:${C.tint};border-left:3px solid ${C.claret};padding:14px 16px;font-size:14px;line-height:1.65;color:${C.ink};">${html}</td></tr></table>`;
}

/** Placed → Confirmed → Shipped → Delivered, with the steps done filled in. */
function progress(step: number): string {
  const steps = ["Placed", "Confirmed", "Shipped", "Delivered"];
  const cells = steps
    .map((label, i) => {
      const done = i <= step;
      return `<td align="center" style="width:25%;padding:0 2px;">
        <div style="height:4px;background:${done ? C.claret : C.line};margin:0 0 8px;"></div>
        <span style="font-size:11px;letter-spacing:.6px;text-transform:uppercase;color:${done ? C.ink : C.soft};${done ? "font-weight:600;" : ""}">${label}</span>
      </td>`;
    })
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 22px;"><tr>${cells}</tr></table>`;
}

function thumb(src?: string): string {
  if (!src) return "";
  const absolute = /^https?:\/\//.test(src) ? src : `${site.url}${src.startsWith("/") ? "" : "/"}${src}`;
  // Small copy from the site's image service (about 3 KB) instead of the 1200 px photo.
  const url = absolute.startsWith(site.url)
    ? `${site.url}/_next/image?url=${encodeURIComponent(absolute.slice(site.url.length))}&w=128&q=75`
    : absolute;
  return `<img src="${esc(url)}" width="56" height="70" alt="" style="display:block;width:56px;height:70px;object-fit:cover;border:1px solid ${C.line};background:${C.tint};" />`;
}

/** Product name without the "(Black · Band 34 · Cup B)" the order line adds. */
function baseName(item: EmailOrderItem): { name: string; variant: string } {
  const variant = item.size !== undefined || item.color !== undefined ? variantLabel(item.color ?? "", item.size ?? "") : "";
  const suffix = variant ? ` (${variant})` : "";
  const name = suffix && item.name.endsWith(suffix) ? item.name.slice(0, -suffix.length) : item.name;
  return { name, variant };
}

function itemsTable(order: EmailOrder, { totals = true }: { totals?: boolean } = {}): string {
  const subtotal = order.items.reduce((s, i) => s + i.priceCents * i.quantity, 0);
  const autoCents = order.autoDiscountCents ?? 0;
  const codeCents = order.discountCents - autoCents;
  const rows = order.items
    .map((item) => {
      const { name, variant } = baseName(item);
      return `<tr>
        <td style="padding:12px 12px 12px 0;border-bottom:1px solid ${C.line};width:58px;vertical-align:top;">${thumb(item.image)}</td>
        <td style="padding:12px 8px 12px 0;border-bottom:1px solid ${C.line};vertical-align:top;font-size:14px;line-height:1.45;">
          <strong style="font-weight:600;">${esc(name)}</strong>
          ${variant ? `<br/><span style="font-size:12.5px;color:${C.soft};">${esc(variant)}</span>` : ""}
          <br/><span style="font-size:12.5px;color:${C.soft};">Qty ${item.quantity} × ${formatPrice(item.priceCents)}</span>
        </td>
        <td align="right" style="padding:12px 0;border-bottom:1px solid ${C.line};vertical-align:top;font-size:14px;white-space:nowrap;">${formatPrice(item.priceCents * item.quantity)}</td>
      </tr>`;
    })
    .join("");
  const line = (label: string, value: string, strong = false) =>
    `<tr><td colspan="2" style="padding:5px 0;font-size:${strong ? 15 : 13.5}px;color:${strong ? C.ink : C.soft};${strong ? "font-weight:700;" : ""}">${label}</td>
     <td align="right" style="padding:5px 0;font-size:${strong ? 15 : 13.5}px;white-space:nowrap;${strong ? "font-weight:700;" : ""}">${value}</td></tr>`;
  const sums = totals
    ? `${line("Subtotal", formatPrice(subtotal))}
       ${autoCents > 0 ? line(esc(order.autoDiscountName ?? "Automatic discount"), `−${formatPrice(autoCents)}`) : ""}
       ${codeCents > 0 ? line(`Discount${order.couponCode ? ` (${esc(order.couponCode)})` : ""}`, `−${formatPrice(codeCents)}`) : ""}
       ${line("Delivery", order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents))}
       <tr><td colspan="3" style="padding:4px 0 0;border-top:1px solid ${C.ink};"></td></tr>
       ${line(order.paymentMethod === "COD" ? "Total to pay on delivery" : "Total", formatPrice(order.totalCents), true)}`
    : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border-top:1px solid ${C.line};">${rows}${sums}</table>`;
}

const PAYMENT: Record<string, string> = {
  COD: "Cash on Delivery",
  BANK: "Bank transfer",
  CARD: "Card (paid online)",
  PAYFAST: "Paid online (PayFast)",
};

/** Delivery address + payment + estimated delivery, side by side (stacks on phones). */
function detailsBlock(order: EmailOrder, { estimate = true }: { estimate?: boolean } = {}): string {
  const address = [
    esc(order.shippingName),
    order.addressLine1 ? esc(order.addressLine1) : "",
    order.addressLine2 ? esc(order.addressLine2) : "",
    esc([order.city, order.province].filter(Boolean).join(", ") + (order.postalCode ? ` ${order.postalCode}` : "")),
    order.phone ? esc(order.phone) : "",
  ]
    .filter(Boolean)
    .join("<br/>");
  const cell = (title: string, html: string) =>
    `<td valign="top" style="display:inline-block;width:100%;max-width:262px;vertical-align:top;padding:0 0 16px;">
      <div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:${C.claret};margin:0 0 6px;font-weight:600;">${title}</div>
      <div style="font-size:13.5px;line-height:1.65;color:${C.ink};">${html}</div>
    </td>`;
  const payment =
    order.paymentMethod === "COD"
      ? `Cash on Delivery<br/>Pay <strong>${formatPrice(order.totalCents)}</strong> to the rider`
      : esc(PAYMENT[order.paymentMethod] ?? order.paymentMethod);
  const when = estimate && order.createdAt ? `<br/><br/><span style="color:${C.soft};">Estimated delivery</span><br/><strong>${estimatedDelivery(order.createdAt)}</strong>` : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px;"><tr>
    ${cell("Delivery address", address)}
    ${cell("Payment", payment + when)}
  </tr></table>`;
}

function orderMeta(order: EmailOrder): string {
  const placed = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" })
    : "";
  return `<p style="font-size:13px;color:${C.soft};margin:0 0 18px;">Order <strong style="color:${C.ink};font-family:Menlo,Consolas,monospace;font-size:14px;">${formatOrderNumber(order.orderNumber)}</strong>${placed ? ` · ${placed}` : ""}</p>`;
}

function actions(order: EmailOrder, extra = ""): string {
  const view = order.link ? button(order.link, "View your order") : button(`${site.url}/track`, "Track your order");
  return `<div style="margin:6px 0 20px;">${extra}${view}${button(`https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(`Order ${formatOrderNumber(order.orderNumber)}: `)}`, "WhatsApp us", false)}</div>`;
}

function courierBox(order: EmailOrder): { html: string; trackHref: string | null } {
  if (!order.courierName && !order.trackingNumber) return { html: "", trackHref: null };
  const courier = findCourier(order.courierName);
  const direct = order.trackingNumber && courier?.deep ? courierTrackingUrl(order.courierName, order.trackingNumber) : null;
  const trackHref = direct ?? order.link ?? null;
  const html = box(`
    <span style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:${C.claret};font-weight:600;">Courier</span><br/>
    <strong style="font-size:15px;">${esc(courier?.name ?? order.courierName ?? "")}</strong>
    ${
      order.trackingNumber
        ? `<br/><br/><span style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:${C.claret};font-weight:600;">Tracking number</span><br/>
           <span style="font-family:Menlo,Consolas,monospace;font-size:20px;letter-spacing:1px;">${esc(order.trackingNumber)}</span>`
        : ""
    }`);
  return { html, trackHref };
}

function buildOrderEmail(kind: OrderEmailKind, order: EmailOrder): { subject: string; html: string } {
  const code = formatOrderNumber(order.orderNumber);
  const name = esc(order.shippingName.trim().split(/\s+/)[0] || "there");
  const cod = order.paymentMethod === "COD";

  if (kind === "placed" && order.paymentMethod === "BANK") {
    return {
      subject: `Order ${code} received – bank transfer details inside`,
      html: shell(
        `Thank you, ${name}! Your order is reserved`,
        `${orderMeta(order)}${progress(0)}
         ${p("We've put your pieces aside. Transfer the total below and we'll pack and ship them the same day the payment arrives.")}
         ${box(`<strong>Bank transfer details</strong><br/>Account title: ${esc(site.bank.title)}<br/>Bank: ${esc(site.bank.bank)}<br/>IBAN: <span style="font-family:Menlo,Consolas,monospace;">${esc(site.bank.iban)}</span><br/>Reference: <span style="font-family:Menlo,Consolas,monospace;">${code}</span><br/><br/>Then send the receipt on WhatsApp (${site.whatsapp.display}) so we can confirm it faster.`)}
         ${itemsTable(order)}${detailsBlock(order)}${actions(order)}`,
        `Transfer ${formatPrice(order.totalCents)} to confirm order ${code}.`
      ),
    };
  }

  if (kind === "placed") {
    const phone = order.phone ? ` on <strong>${esc(order.phone)}</strong>` : "";
    const next = whatsappConfigured()
      ? `<strong>One quick step:</strong> we've sent you a WhatsApp message${phone}. Tap <strong>Confirm order</strong> and we'll pack it straight away.`
      : order.link
        ? `<strong>One quick step:</strong> please confirm your order with <strong>View your order</strong> below (or reply when we WhatsApp you${phone}), and we'll pack it straight away.`
        : `<strong>Next:</strong> we'll WhatsApp or call you${phone} to confirm your order, then pack it straight away.`;
    return {
      subject: `Thank you for your order ${code}`,
      html: shell(
        `Thank you for your order, ${name}!`,
        `${orderMeta(order)}${progress(0)}
         ${box(next)}
         ${itemsTable(order)}${detailsBlock(order)}${actions(order)}
         ${p(`Not the right size? Unworn pieces with tags can be exchanged within ${site.exchangeDays} days.`, `font-size:12.5px;color:${C.soft};`)}`,
        cod
          ? `Order ${code}: ${formatPrice(order.totalCents)}, Cash on Delivery. ${whatsappConfigured() ? "Tap Confirm order in our WhatsApp message." : "Please confirm your order."}`
          : `Order ${code} received.`
      ),
    };
  }

  if (kind === "confirmed") {
    return {
      subject: `Order ${code} confirmed ✓`,
      html: shell(
        `Your order is confirmed, ${name}`,
        `${orderMeta(order)}${progress(1)}
         ${p(`Thank you for confirming. We're packing your order now and will hand it to the courier soon. As soon as it's dispatched you'll get the <strong>courier tracking number</strong> by email${whatsappConfigured() ? " and WhatsApp" : ""}.`)}
         ${itemsTable(order)}${detailsBlock(order)}${actions(order)}`,
        `We're packing order ${code}. Tracking number coming soon.`
      ),
    };
  }

  if (kind === "paid") {
    return {
      subject: `Payment received – order ${code}`,
      html: shell(
        `Payment received, ${name}`,
        `${orderMeta(order)}${progress(1)}
         ${p(`Your payment is confirmed and we're packing your order for delivery to ${esc(order.city)}. You'll get the courier tracking number as soon as it's dispatched.`)}
         ${itemsTable(order)}${detailsBlock(order)}${actions(order)}`,
        `Payment received for order ${code}.`
      ),
    };
  }

  if (kind === "shipped" || kind === "tracking") {
    const { html: courier, trackHref } = courierBox(order);
    const updated = kind === "tracking";
    return {
      subject: updated ? `Tracking number for your order ${code}` : `Your order ${code} is on its way 📦`,
      html: shell(
        updated ? `Here's your tracking number, ${name}` : `Your order is on its way, ${name}!`,
        `${orderMeta(order)}${progress(2)}
         ${p(`${updated ? "We've updated your parcel's courier details. It's on its way" : "Your parcel has been handed to the courier and is heading"} to ${esc(order.city)}. The rider will call you before delivery${cod ? ` – please keep <strong>${formatPrice(order.totalCents)}</strong> ready` : ""}.`)}
         ${courier}
         <div style="margin:0 0 22px;">${trackHref ? button(trackHref, "Track your parcel") : ""}${order.link && trackHref !== order.link ? button(order.link, "View your order", false) : ""}</div>
         ${itemsTable(order, { totals: false })}${detailsBlock(order, { estimate: false })}
         ${p(`Questions about your parcel? WhatsApp us at <a href="https://wa.me/${site.whatsapp.number}" style="color:${C.claret};">${site.whatsapp.display}</a> with your order number.`, `font-size:12.5px;color:${C.soft};`)}`,
        order.trackingNumber ? `${order.courierName ?? "Courier"} tracking: ${order.trackingNumber}` : `Order ${code} has been dispatched.`
      ),
    };
  }

  if (kind === "cancelled") {
    return {
      subject: `Order ${code} cancelled`,
      html: shell(
        `Your order has been cancelled`,
        `${orderMeta(order)}
         ${p(`Hi ${name}, order ${code} has been cancelled${cod ? "" : " and any payment will be refunded"}. If you didn't ask for this, or you'd like to order again, just message us on WhatsApp and we'll help.`)}
         ${itemsTable(order, { totals: false })}
         <div style="margin:6px 0 20px;">${button(`${site.url}/shop`, "Shop again")}${button(`https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(`Order ${code}: `)}`, "WhatsApp us", false)}</div>`,
        `Order ${code} has been cancelled.`
      ),
    };
  }

  return {
    subject: `Delivered – order ${code}`,
    html: shell(
      `Delivered – enjoy, ${name}!`,
      `${orderMeta(order)}${progress(3)}
       ${p(`Your order has been delivered. We hope it fits beautifully. If the size isn't right, you can exchange unworn pieces with tags within ${site.exchangeDays} days – just message us on WhatsApp.`)}
       ${p("Happy with it? A short review on the product page helps other women choose their size.")}
       ${itemsTable(order, { totals: false })}
       <div style="margin:6px 0 20px;">${button(`${site.url}/shop`, "Shop again")}${order.link ? button(order.link, "View your order", false) : ""}</div>`,
      `Order ${code} delivered.`
    ),
  };
}

type OrderRecord = {
  id: string;
  orderNumber: number;
  email: string;
  phone?: string;
  shippingName: string;
  paymentMethod: string;
  totalCents: number;
  shippingCents: number;
  discountCents: number;
  couponCode: string | null;
  autoDiscountName?: string | null;
  autoDiscountCents?: number;
  addressLine1?: string;
  addressLine2?: string | null;
  city: string;
  province?: string | null;
  postalCode?: string;
  createdAt?: Date;
  courierName?: string | null;
  trackingNumber?: string | null;
  items: { name: string; quantity: number; priceCents: number; image?: string; size?: string; color?: string }[];
};

/** Shapes a Prisma order (with items) into the email payload. */
export function toEmailOrder(order: OrderRecord): EmailOrder {
  let link: string | undefined;
  try {
    link = orderLink(order);
  } catch {
    link = undefined; // AUTH_SECRET missing: emails fall back to /track
  }
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    email: order.email,
    phone: order.phone,
    shippingName: order.shippingName,
    paymentMethod: order.paymentMethod,
    totalCents: order.totalCents,
    shippingCents: order.shippingCents,
    discountCents: order.discountCents,
    couponCode: order.couponCode,
    autoDiscountName: order.autoDiscountName ?? null,
    autoDiscountCents: order.autoDiscountCents ?? 0,
    addressLine1: order.addressLine1,
    addressLine2: order.addressLine2 ?? null,
    city: order.city,
    province: order.province ?? null,
    postalCode: order.postalCode,
    createdAt: order.createdAt,
    courierName: order.courierName ?? null,
    trackingNumber: order.trackingNumber ?? null,
    link,
    items: order.items.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      priceCents: i.priceCents,
      image: i.image,
      size: i.size,
      color: i.color,
    })),
  };
}

/** Subject + HTML of an order email (also used to preview the designs). */
export function renderOrderEmail(kind: OrderEmailKind, order: EmailOrder): { subject: string; html: string } {
  return buildOrderEmail(kind, order);
}

/** Fire-and-forget: never throws, never blocks an order on email problems. */
export async function sendOrderEmail(kind: OrderEmailKind, order: EmailOrder): Promise<boolean> {
  try {
    const { subject, html } = buildOrderEmail(kind, order);
    return await deliver(order.email, subject, html);
  } catch (error) {
    console.error(`order email (${kind}) failed:`, error);
    return false;
  }
}

/**
 * Loads an order and sends its notification(s). Call inside `after()` so email
 * latency never delays the customer's response. Safe to await — it swallows
 * its own errors. The send is written to the order's timeline.
 */
export async function dispatchOrderEmails(
  orderId: string,
  kind: OrderEmailKind,
  opts?: { alertAdmin?: boolean }
): Promise<void> {
  try {
    const order = await db.order.findUnique({
      where: { id: orderId },
      include: {
        items: { select: { name: true, quantity: true, priceCents: true, productId: true, image: true, size: true, color: true } },
      },
    });
    if (!order) return;
    const payload = toEmailOrder(order);
    const sent = await sendOrderEmail(kind, payload);
    if (sent) {
      await db.orderEvent
        .create({ data: { orderId, kind: "EMAIL", message: `Email sent to the customer: ${EMAIL_LABELS[kind]}`, actor: "system" } })
        .catch(() => {});
    }
    if (opts?.alertAdmin) {
      await sendAdminOrderAlert(payload);
      // Partners' feed + emails (imported lazily: activity.ts imports this file).
      const { recordOrderArrived } = await import("./activity");
      await recordOrderArrived(kind, order);
    }
  } catch (error) {
    console.error(`dispatchOrderEmails(${kind}) failed:`, error);
  }
}

const EMAIL_LABELS: Record<OrderEmailKind, string> = {
  placed: "order details",
  confirmed: "order confirmed",
  paid: "payment received",
  shipped: "shipped, with tracking",
  tracking: "tracking number updated",
  delivered: "delivered",
  cancelled: "order cancelled",
};

/** Password-reset link. Never throws. */
export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  try {
    await deliver(
      to,
      `Reset your ${site.name} password`,
      shell(
        "Reset your password",
        `${p(`We received a request to reset the password for your ${esc(site.name)} account. Click below to choose a new one – this link expires in 1 hour.`)}
         <div style="margin:18px 0 22px;">${button(resetUrl, "Reset password")}</div>
         ${p(`If you didn't ask for this, you can safely ignore this email – your password won't change. Link not working? Paste this into your browser:<br/><span style="font-size:12px;word-break:break-all;">${esc(resetUrl)}</span>`, `font-size:13px;color:${C.soft};`)}`
      )
    );
  } catch (error) {
    console.error("password reset email failed:", error);
  }
}

/**
 * Abandoned-checkout reminder, sent when the shop clicks "Email reminder" in
 * /admin/checkouts. Returns whether it was accepted. Never throws.
 */
export async function sendCartReminderEmail(
  to: string,
  draft: { name: string; items: { name: string; quantity: number; priceCents: number; image: string }[]; subtotalCents: number },
  recoverUrl: string
): Promise<boolean> {
  try {
    const first = draft.name.trim().split(/\s+/)[0];
    const rows = draft.items
      .slice(0, 6)
      .map(
        (i) => `<tr>
        <td style="padding:10px 12px 10px 0;border-bottom:1px solid ${C.line};width:58px;">${thumb(i.image)}</td>
        <td style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:14px;">${esc(i.name)} × ${i.quantity}</td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:14px;white-space:nowrap;">${formatPrice(i.priceCents * i.quantity)}</td>
      </tr>`
      )
      .join("");
    return await deliver(
      to,
      "You left something in your bag",
      shell(
        `${first ? `${esc(first)}, your` : "Your"} bag is saved`,
        `${p("You were nearly done. We've kept your picks so you can finish in one tap. Our batches are small, so sizes can sell out.")}
         <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;">${rows}</table>
         <div style="margin:0 0 18px;">${button(recoverUrl, "Finish my order")}</div>
         ${p("Cash on Delivery available. Not you, or changed your mind? Just ignore this email; we won't send another.", `font-size:12px;color:${C.soft};`)}`
      )
    );
  } catch (error) {
    console.error("cart reminder email failed:", error);
    return false;
  }
}

/** "Back in stock" alert for a single waiting shopper. Never throws. */
export async function sendBackInStockEmail(
  to: string,
  product: { name: string; slug: string; priceCents: number }
): Promise<void> {
  try {
    await deliver(
      to,
      `${product.name} is back in stock`,
      shell(
        `${esc(product.name)} is back`,
        `${p(`Good news – <strong>${esc(product.name)}</strong> is available again at ${formatPrice(product.priceCents)}. Our batches are small, so grab yours before it sells out again.`)}
         <div style="margin:0 0 18px;">${button(`${site.url}/product/${encodeURIComponent(product.slug)}`, `Shop ${esc(product.name)}`)}</div>
         ${p("You're receiving this because you asked to be told when it returned.", `font-size:12px;color:${C.soft};`)}`
      )
    );
  } catch (error) {
    console.error("back-in-stock email failed:", error);
  }
}

/**
 * Emails everyone waiting on a restocked product, then marks them notified so
 * they're never emailed twice. Call inside `after()`. Never throws.
 */
export async function dispatchBackInStock(productId: string): Promise<void> {
  try {
    const product = await db.product.findUnique({
      where: { id: productId },
      select: { name: true, slug: true, priceCents: true, stock: true },
    });
    if (!product || product.stock <= 0) return;

    const waiting = await db.stockNotification.findMany({
      where: { productId, notifiedAt: null },
      select: { id: true, email: true },
      take: 500,
    });
    if (waiting.length === 0) return;

    for (const row of waiting) {
      await sendBackInStockEmail(row.email, product);
    }
    await db.stockNotification.updateMany({
      where: { id: { in: waiting.map((w) => w.id) } },
      data: { notifiedAt: new Date() },
    });
  } catch (error) {
    console.error("dispatchBackInStock failed:", error);
  }
}

/** Heads-up to the store owner when an order arrives. Off unless ORDER_ALERT_EMAIL is set. */
export async function sendAdminOrderAlert(order: EmailOrder): Promise<void> {
  const to = process.env.ORDER_ALERT_EMAIL;
  if (!to) return;
  try {
    const itemsText = order.items
      .map((i) => {
        const { name, variant } = baseName(i);
        return `${esc(name)}${variant ? ` (${esc(variant)})` : ""} × ${i.quantity}`;
      })
      .join("<br/>");
    const code = formatOrderNumber(order.orderNumber);
    await deliver(
      to,
      `New order ${code} – ${formatPrice(order.totalCents)} ${order.paymentMethod} (${order.city})`,
      shell(
        "New order received",
        `${p(`<strong style="font-family:Menlo,Consolas,monospace;">${code}</strong><br/>
           <strong>${esc(order.shippingName)}</strong> · ${esc(order.city)} · ${esc(PAYMENT[order.paymentMethod] ?? order.paymentMethod)}${order.phone ? `<br/>${esc(order.phone)}` : ""}<br/><br/>
           ${itemsText}<br/><br/>
           Total: <strong>${formatPrice(order.totalCents)}</strong>`)}
         <div style="margin:0 0 10px;">${button(`${site.url}/admin/orders/${order.id}`, "Open the order")}</div>`
      )
    );
  } catch (error) {
    console.error("admin order alert failed:", error);
  }
}
