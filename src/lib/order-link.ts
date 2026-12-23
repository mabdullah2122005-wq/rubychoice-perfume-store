// Private "view your order" links for emails and WhatsApp (server only):
//   https://rubychoice.com/order/482917-k3j9x2pq7mfa
// The first part is the order code, the second a signature (HMAC of the
// order's internal id with AUTH_SECRET), so the link can't be guessed or
// changed into someone else's order. No database column is needed.
import { createHmac, timingSafeEqual } from "node:crypto";
import { site } from "./site";
import { formatOrderNumber, parseOrderNumber } from "./format";

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return s;
}

function signature(orderId: string): string {
  return createHmac("sha256", secret()).update(`order-link:${orderId}`).digest("base64url").slice(0, 16);
}

export function orderToken(order: { id: string; orderNumber: number }): string {
  return `${formatOrderNumber(order.orderNumber).slice(3)}-${signature(order.id)}`;
}

export function orderLink(order: { id: string; orderNumber: number }): string {
  return `${site.url}/order/${orderToken(order)}`;
}

/** Splits a token into the order number and its signature (not yet checked). */
export function readOrderToken(token: string): { orderNumber: number; sig: string } | null {
  const m = token.match(/^(\d{6,8})-([A-Za-z0-9_-]{16})$/);
  if (!m) return null;
  const orderNumber = parseOrderNumber(m[1]);
  return orderNumber ? { orderNumber, sig: m[2] } : null;
}

/** True when the signature belongs to this order. */
export function tokenMatches(orderId: string, sig: string): boolean {
  const want = Buffer.from(signature(orderId));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}
