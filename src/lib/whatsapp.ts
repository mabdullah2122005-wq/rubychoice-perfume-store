// WhatsApp order messages through Meta's WhatsApp Cloud API (server only).
//
//   order placed (COD)  → template "order_confirmation" with two buttons:
//                         [Confirm order] [Cancel order]
//   customer taps Confirm → order CONFIRMED, "confirmed" email, thank-you reply
//   customer taps Cancel  → "Are you sure?" [Yes, cancel it] [No, keep it]
//                         → Yes: order CANCELLED, pieces back in stock, email
//   no answer by the next morning → one reminder (daily cron)
//   shipped with a tracking number → template "order_shipped" + "Track order" button
//
// Without WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID nothing is sent and the
// store works as before (customers confirm with the link in their email; staff
// message waiting customers with the admin's "Confirm on WhatsApp" link).
// Setup and the exact template texts: docs/WHATSAPP_SETUP.md.
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { site } from "./site";
import { formatOrderNumber, formatPrice, parseOrderNumber } from "./format";
import { variantLabel } from "./catalog";
import { waNumber } from "./admin-utils";
import { orderToken } from "./order-link";
import { findCourier } from "./couriers";
import { recordActivity } from "./activity";
import { whatsappConfigured, WHATSAPP_TEMPLATES } from "./whatsapp-config";
import { changeOrderStatus, OrderChangeError } from "./order-status";

export { whatsappConfigured };

type Kind = "CONFIRM" | "REMINDER" | "SHIPPED" | "REPLY";

function endpoint(): string {
  const base = process.env.WHATSAPP_API_URL || "https://graph.facebook.com";
  const version = process.env.WHATSAPP_API_VERSION || "v23.0";
  return `${base}/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
}

/** Template values may not contain new lines, tabs or long runs of spaces. */
function param(text: string, max = 300): { type: "text"; text: string } {
  const clean = text.replace(/\s+/g, " ").trim();
  return { type: "text", text: (clean.length > max ? `${clean.slice(0, max - 1)}…` : clean) || "-" };
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

/** Sends one message and logs it. True when Meta accepted it. Never throws. */
async function send(
  to: string,
  message: Record<string, unknown>,
  log: { orderId: string | null; kind: Kind; body: string }
): Promise<boolean> {
  if (!whatsappConfigured()) return false;
  let waId: string | null = null;
  let error = "";
  try {
    const res = await fetch(endpoint(), {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, ...message }),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => ({}))) as {
      messages?: { id: string }[];
      error?: { message?: string; code?: number; error_data?: { details?: string } };
    };
    if (res.ok && data.messages?.[0]?.id) waId = data.messages[0].id;
    else error = [data.error?.code, data.error?.error_data?.details || data.error?.message || `HTTP ${res.status}`].filter(Boolean).join(": ");
  } catch (e) {
    error = e instanceof Error ? e.message : "network error";
  }
  await db.whatsAppMessage
    .create({
      data: {
        orderId: log.orderId,
        waId,
        direction: "OUT",
        kind: log.kind,
        phone: to,
        body: log.body.slice(0, 1000),
        status: waId ? "SENT" : "FAILED",
        error: error.slice(0, 300),
      },
    })
    .catch((e) => console.error("whatsapp log failed:", e));
  if (error) console.error(`whatsapp ${log.kind} failed:`, error);
  return Boolean(waId);
}

async function timeline(orderId: string, message: string, actor = "system") {
  await db.orderEvent.create({ data: { orderId, kind: "WHATSAPP", message, actor } }).catch(() => {});
}

const orderForMessage = (orderId: string) =>
  db.order.findUnique({
    where: { id: orderId },
    include: { items: { select: { name: true, quantity: true, size: true, color: true } } },
  });

type MessageOrder = NonNullable<Awaited<ReturnType<typeof orderForMessage>>>;

/** "Lace Balconette Bra (Black · Band 36 · Cup C) x1, …" (order lines already name the variant). */
function itemsSummary(order: MessageOrder): string {
  return order.items
    .map((i) => {
      const variant = variantLabel(i.color, i.size);
      const named = !variant || i.name.endsWith(`(${variant})`);
      return `${named ? i.name : `${i.name} (${variant})`} x${i.quantity}`;
    })
    .join(", ");
}

/**
 * The "please confirm your order" message with Confirm / Cancel buttons, for a
 * COD order still waiting (PENDING). `reminder` = the one follow-up.
 */
export async function requestOrderConfirmation(orderId: string, { reminder = false } = {}): Promise<boolean> {
  try {
    if (!whatsappConfigured()) return false;
    const order = await orderForMessage(orderId);
    if (!order || order.status !== "PENDING" || order.paymentMethod !== "COD") return false;
    const to = waNumber(order.phone);
    if (!to) {
      await timeline(order.id, "WhatsApp confirmation not sent: the phone number doesn't look like a WhatsApp number. Please call the customer.");
      return false;
    }
    const code = formatOrderNumber(order.orderNumber);
    const values = [
      firstName(order.shippingName),
      code,
      itemsSummary(order),
      `${formatPrice(order.totalCents)} (Cash on Delivery)`,
      [order.addressLine1, order.addressLine2, order.city].filter(Boolean).join(", "),
    ];
    const ok = await send(
      to,
      {
        type: "template",
        template: {
          name: WHATSAPP_TEMPLATES.confirm,
          language: { code: WHATSAPP_TEMPLATES.language },
          components: [
            { type: "body", parameters: values.map((v) => param(v)) },
            { type: "button", sub_type: "quick_reply", index: "0", parameters: [{ type: "payload", payload: `CONFIRM:${order.id}` }] },
            { type: "button", sub_type: "quick_reply", index: "1", parameters: [{ type: "payload", payload: `CANCEL:${order.id}` }] },
          ],
        },
      },
      { orderId: order.id, kind: reminder ? "REMINDER" : "CONFIRM", body: `Confirm order ${code}? ${values.join(" | ")}` }
    );
    await timeline(
      order.id,
      ok
        ? reminder
          ? "WhatsApp reminder sent: please confirm the order"
          : "WhatsApp sent: please confirm the order (Confirm / Cancel buttons)"
        : "WhatsApp confirmation could not be sent. Please confirm by phone (see the WhatsApp panel for the reason)."
    );
    return ok;
  } catch (error) {
    console.error("requestOrderConfirmation failed:", error);
    return false;
  }
}

/** "Your order is on its way" with courier, tracking number and a Track button. */
export async function sendShippedUpdate(orderId: string): Promise<boolean> {
  try {
    if (!whatsappConfigured()) return false;
    const order = await orderForMessage(orderId);
    if (!order || order.status !== "SHIPPED" || !order.trackingNumber) return false;
    const to = waNumber(order.phone);
    if (!to) return false;
    const code = formatOrderNumber(order.orderNumber);
    const values = [
      firstName(order.shippingName),
      code,
      findCourier(order.courierName)?.name ?? order.courierName ?? "our courier",
      order.trackingNumber,
      order.paymentMethod === "COD" ? `${formatPrice(order.totalCents)} (Cash on Delivery)` : "Already paid",
    ];
    const ok = await send(
      to,
      {
        type: "template",
        template: {
          name: WHATSAPP_TEMPLATES.shipped,
          language: { code: WHATSAPP_TEMPLATES.language },
          components: [
            { type: "body", parameters: values.map((v) => param(v)) },
            // The template's button links to https://rubychoice.com/order/{{1}}.
            { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: orderToken(order) }] },
          ],
        },
      },
      { orderId: order.id, kind: "SHIPPED", body: `Order ${code} shipped: ${values.join(" | ")}` }
    );
    await timeline(order.id, ok ? `WhatsApp sent: shipped with ${values[2]} ${order.trackingNumber}` : "WhatsApp tracking message could not be sent (see the WhatsApp panel).");
    return ok;
  } catch (error) {
    console.error("sendShippedUpdate failed:", error);
    return false;
  }
}

/** A plain reply (allowed within 24 hours of the customer's last message). */
async function reply(to: string, text: string, orderId: string | null): Promise<void> {
  await send(to, { type: "text", text: { body: text, preview_url: false } }, { orderId, kind: "REPLY", body: text });
}

async function replyWithButtons(to: string, text: string, buttons: { id: string; title: string }[], orderId: string): Promise<void> {
  await send(
    to,
    {
      type: "interactive",
      interactive: {
        type: "button",
        body: { text },
        action: { buttons: buttons.map((b) => ({ type: "reply", reply: { id: b.id, title: b.title.slice(0, 20) } })) },
      },
    },
    { orderId, kind: "REPLY", body: `${text} [${buttons.map((b) => b.title).join("] [")}]` }
  );
}

/**
 * The order behind each daily reminder: COD orders still waiting that got the
 * first message at least 12 hours ago, no reminder yet and no answer.
 * Called by api/cron/daily. Returns how many reminders went out.
 */
export async function sendConfirmationReminders(now = new Date()): Promise<number> {
  if (!whatsappConfigured()) return 0;
  const waiting = await db.order.findMany({
    where: {
      status: "PENDING",
      paymentMethod: "COD",
      createdAt: { lte: new Date(now.getTime() - 12 * 3600_000), gte: new Date(now.getTime() - 4 * 86400_000) },
      whatsapp: { some: { kind: "CONFIRM", direction: "OUT", status: { not: "FAILED" } }, none: { OR: [{ kind: "REMINDER" }, { direction: "IN" }] } },
    },
    select: { id: true },
    take: 100,
  });
  let sent = 0;
  for (const o of waiting) if (await requestOrderConfirmation(o.id, { reminder: true })) sent++;
  return sent;
}

// ---- Incoming: webhook -------------------------------------------------------

type WebhookMessage = {
  from: string;
  id: string;
  type: string;
  context?: { id?: string };
  text?: { body?: string };
  button?: { payload?: string; text?: string };
  interactive?: { type?: string; button_reply?: { id?: string; title?: string } };
};
type WebhookStatus = {
  id: string;
  status: string;
  errors?: { code?: number; title?: string; message?: string; error_data?: { details?: string } }[];
};
export type WebhookPayload = {
  object?: string;
  entry?: { changes?: { field?: string; value?: { messages?: WebhookMessage[]; statuses?: WebhookStatus[] } }[] }[];
};

const RANK: Record<string, number> = { SENT: 1, DELIVERED: 2, READ: 3 };

const CANCEL_QUESTION = "Do you want to cancel order";
const YES = /^(yes|y|yess|yes please|ok|okay|confirm|confirmed|haan|han|ha|ji|jee|g|done|1|✅|👍)[.!\s]*$/i;
const NO = /^(no|cancel|cancel order|nahi|nahin|na|2|❌)[.!\s]*$/i;

export async function handleWhatsAppWebhook(payload: WebhookPayload): Promise<void> {
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value ?? {};
      for (const status of value.statuses ?? []) await onStatus(status).catch((e) => console.error("whatsapp status failed:", e));
      for (const message of value.messages ?? []) await onMessage(message).catch((e) => console.error("whatsapp message failed:", e));
    }
  }
}

async function onStatus(s: WebhookStatus): Promise<void> {
  const next = s.status.toUpperCase();
  const row = await db.whatsAppMessage.findUnique({ where: { waId: s.id }, select: { id: true, status: true, orderId: true, kind: true } });
  if (!row) return;
  if (next === "FAILED") {
    const err = s.errors?.[0];
    const reason = [err?.code, err?.error_data?.details || err?.message || err?.title].filter(Boolean).join(": ");
    await db.whatsAppMessage.update({ where: { id: row.id }, data: { status: "FAILED", error: reason.slice(0, 300) } });
    if (row.orderId && row.kind !== "REPLY") {
      await timeline(row.orderId, `WhatsApp message was not delivered${reason ? ` (${reason})` : ""}. Please call the customer.`);
    }
    return;
  }
  // Receipts can arrive together and out of order: only ever move the tick
  // forward, checked in the same statement (a late "delivered" never undoes "read").
  const lower = Object.keys(RANK).filter((k) => RANK[k] < (RANK[next] ?? 0));
  if (lower.length) {
    await db.whatsAppMessage.updateMany({ where: { id: row.id, status: { in: lower } }, data: { status: next } });
  }
}

/** The customer's waiting order this message is about, if we can tell. */
async function orderFor(from: string, orderId: string | null, contextWaId?: string) {
  let id = orderId;
  if (!id && contextWaId) {
    id = (await db.whatsAppMessage.findUnique({ where: { waId: contextWaId }, select: { orderId: true } }))?.orderId ?? null;
  }
  if (id) {
    const order = await db.order.findUnique({ where: { id }, select: { id: true, orderNumber: true, status: true, phone: true, shippingName: true, paymentMethod: true } });
    // Only the person the order belongs to can answer for it.
    return order && waNumber(order.phone) === from ? order : null;
  }
  // A typed "yes"/"no": their only COD order waiting in the last 14 days.
  const recent = await db.order.findMany({
    where: { status: "PENDING", paymentMethod: "COD", createdAt: { gte: new Date(Date.now() - 14 * 86400_000) } },
    select: { id: true, orderNumber: true, status: true, phone: true, shippingName: true, paymentMethod: true },
    orderBy: { createdAt: "desc" },
    take: 300,
  });
  const theirs = recent.filter((o) => waNumber(o.phone) === from);
  return theirs.length === 1 ? theirs[0] : null;
}

async function onMessage(m: WebhookMessage): Promise<void> {
  const from = m.from.replace(/\D/g, "");
  const tapped = m.type === "button" ? m.button?.payload ?? "" : m.type === "interactive" ? m.interactive?.button_reply?.id ?? "" : "";
  const shown = m.type === "button" ? m.button?.text ?? "" : m.type === "interactive" ? m.interactive?.button_reply?.title ?? "" : m.type === "text" ? m.text?.body ?? "" : `[${m.type}]`;

  const [action, idFromButton] = tapped.includes(":") ? [tapped.slice(0, tapped.indexOf(":")), tapped.slice(tapped.indexOf(":") + 1)] : ["", null];
  const typed = m.type === "text" ? (m.text?.body ?? "").trim() : "";
  // A typed "I confirm my order RC-413377" (customers who write in themselves;
  // the site no longer pre-fills it). Customer-started chats are free.
  const named = typed.match(/\bRC[-\s]?(\d{6,8})\b/i);
  const namedNumber = named ? parseOrderNumber(named[1]) : null;
  const namedId = namedNumber
    ? (await db.order.findUnique({ where: { orderNumber: namedNumber }, select: { id: true } }))?.id ?? null
    : null;
  const order = await orderFor(from, idFromButton ?? namedId, m.context?.id);
  let intent =
    action ||
    (YES.test(typed) ? "CONFIRM" : NO.test(typed) ? "CANCEL" : namedId && /\bconfirm/i.test(typed) ? "CONFIRM" : namedId && /\bcancel/i.test(typed) ? "CANCEL" : "");
  if (!action && !namedId && intent && order) {
    // A typed "yes"/"no" right after "Do you want to cancel?" answers that question.
    const last = await db.whatsAppMessage.findFirst({
      where: { orderId: order.id, direction: "OUT" },
      orderBy: { createdAt: "desc" },
      select: { body: true },
    });
    if (last?.body.startsWith(CANCEL_QUESTION)) intent = intent === "CONFIRM" ? "CANCEL_YES" : "KEEP";
  }

  // Save it first; Meta sometimes sends the same message twice, and the
  // unique message id makes the second copy stop here.
  try {
    await db.whatsAppMessage.create({
      data: { orderId: order?.id ?? null, waId: m.id, direction: "IN", kind: "INBOUND", phone: from, body: shown.slice(0, 1000), status: "RECEIVED" },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return;
    throw error;
  }

  if (!order || !intent) {
    // A question or anything else: tell the team, and answer once in 12 hours.
    await recordActivity({
      area: "orders",
      kind: "WHATSAPP_MESSAGE",
      notify: "orders",
      title: `WhatsApp from ${order ? `${order.shippingName} (${formatOrderNumber(order.orderNumber)})` : `+${from}`}`,
      body: shown.slice(0, 500),
      href: order ? `/admin/orders/${order.id}` : "/admin/orders",
    });
    if (order) await timeline(order.id, `Customer wrote on WhatsApp: "${shown.slice(0, 300)}"`, "customer");
    const lastReply = await db.whatsAppMessage.findFirst({
      where: { phone: from, direction: "OUT", kind: "REPLY", createdAt: { gte: new Date(Date.now() - 12 * 3600_000) } },
      select: { id: true },
    });
    if (!lastReply) {
      await reply(from, `Thank you for your message! Our team will reply here soon. ${site.name}`, order?.id ?? null);
    }
    return;
  }

  const code = formatOrderNumber(order.orderNumber);
  const name = firstName(order.shippingName);
  const confirm = async () => {
    await changeOrderStatus({ orderId: order.id, status: "CONFIRMED", actor: "customer", via: "on WhatsApp", onlyFrom: ["PENDING"] });
    await reply(
      from,
      `Shukriya ${name}! ✅ Your order ${code} is confirmed. We're packing it now and will send you the courier tracking number as soon as it's dispatched.`,
      order.id
    );
  };

  try {
    if (intent === "CONFIRM" || intent === "KEEP") {
      if (order.status === "PENDING") return await confirm();
      if (order.status === "CANCELLED") {
        return await reply(from, `Order ${code} was cancelled. To order again, visit ${site.url.replace(/^https?:\/\//, "")} or message us on ${site.whatsapp.display}.`, order.id);
      }
      return await reply(from, intent === "KEEP" ? `Great, your order ${code} stays as it is.` : `Your order ${code} is already confirmed. Thank you!`, order.id);
    }

    if (intent === "CANCEL") {
      if (order.status === "PENDING" || order.status === "CONFIRMED") {
        return await replyWithButtons(
          from,
          `${CANCEL_QUESTION} ${code}?`,
          [
            { id: `CANCEL_YES:${order.id}`, title: "Yes, cancel it" },
            { id: `KEEP:${order.id}`, title: "No, keep my order" },
          ],
          order.id
        );
      }
      if (order.status === "CANCELLED") return await reply(from, `Order ${code} is already cancelled.`, order.id);
      return await reply(from, `Order ${code} has already been dispatched, so it can't be cancelled here. Please message us on ${site.whatsapp.display} and we'll help.`, order.id);
    }

    if (intent === "CANCEL_YES") {
      if (order.status === "PENDING" || order.status === "CONFIRMED") {
        await changeOrderStatus({ orderId: order.id, status: "CANCELLED", actor: "customer", via: "on WhatsApp", onlyFrom: ["PENDING", "CONFIRMED"] });
        return await reply(from, `Your order ${code} has been cancelled. We hope to see you again soon, ${name}.`, order.id);
      }
      return await reply(from, order.status === "CANCELLED" ? `Order ${code} is already cancelled.` : `Order ${code} has already been dispatched. Please message us on ${site.whatsapp.display}.`, order.id);
    }
  } catch (error) {
    const why = error instanceof OrderChangeError ? error.message : "error";
    console.error("whatsapp action failed:", why, error);
    await timeline(order.id, `The customer tapped "${shown}" on WhatsApp but the order could not be updated (${why}). Please check it.`);
  }
}
