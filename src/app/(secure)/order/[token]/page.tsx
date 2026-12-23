import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice, formatOrderNumber, estimatedDelivery } from "@/lib/format";
import { variantLabel } from "@/lib/catalog";
import { readOrderToken, tokenMatches } from "@/lib/order-link";
import { findCourier, courierTrackingUrl } from "@/lib/couriers";
import { whatsappConfigured } from "@/lib/whatsapp-config";
import { OrderResponse, CopyNumber } from "@/components/OrderActions";

// The customer's private order page, opened from the "View your order" /
// "Track" buttons in emails and WhatsApp (signed link, see order-link.ts).
// Rendered per request by the (secure) layout, so it's always current.
export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

const STEPS = ["Placed", "Confirmed", "Shipped", "Delivered"];
const stepOf = (status: string) =>
  ({ PENDING: 0, CONFIRMED: 1, PAID: 1, SHIPPED: 2, DELIVERED: 3 })[status] ?? -1;

const when = (d: Date) =>
  d.toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" });

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const read = readOrderToken(token);
  const order = read
    ? await db.order.findUnique({ where: { orderNumber: read.orderNumber }, include: { items: true } })
    : null;

  if (!read || !order || !tokenMatches(order.id, read.sig)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-4xl">We couldn&apos;t open this order</h1>
        <p className="mt-4 text-ink-soft">The link may be cut off. Copy the whole link from your email, or look the order up with its number.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/track" className="btn-primary">Track my order</Link>
          <a href={`https://wa.me/${site.whatsapp.number}`} className="btn-outline">WhatsApp us</a>
        </div>
      </div>
    );
  }

  const code = formatOrderNumber(order.orderNumber);
  const step = stepOf(order.status);
  const cancelled = order.status === "CANCELLED";
  const cod = order.paymentMethod === "COD";
  const waitingForCustomer = cod && order.status === "PENDING";
  const courier = findCourier(order.courierName);
  const trackUrl = order.trackingNumber ? courierTrackingUrl(order.courierName, order.trackingNumber) : null;
  const subtotal = order.items.reduce((s, i) => s + i.priceCents * i.quantity, 0);
  const codeDiscount = order.discountCents - order.autoDiscountCents;
  const wa = `https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(`Order ${code}: `)}`;

  const headline = cancelled
    ? "This order was cancelled"
    : waitingForCustomer
      ? "Please confirm your order"
      : order.status === "PENDING"
        ? order.paymentMethod === "BANK"
          ? "Waiting for your bank transfer"
          : "Waiting for payment"
        : order.status === "SHIPPED"
          ? "Your order is on its way"
          : order.status === "DELIVERED"
            ? "Delivered – enjoy!"
            : "Confirmed – we're packing it";

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
      <p className="text-xs uppercase tracking-[0.3em] text-gold-dark">Your order</p>
      <h1 className="mt-2 font-serif text-3xl sm:text-4xl">{headline}</h1>
      <p className="mt-2 text-sm text-ink-soft">
        <span className="font-mono font-medium text-ink">{code}</span> · placed {when(order.createdAt)}
      </p>

      {!cancelled && (
        <ol className="mt-8 flex items-start" aria-label="Order progress">
          {STEPS.map((label, i) => (
            <li key={label} className="relative flex-1 text-center">
              {i > 0 && <span aria-hidden className={`absolute right-1/2 top-[7px] h-0.5 w-full ${i <= step ? "bg-gold" : "bg-parchment"}`} />}
              <span aria-hidden className={`relative z-10 mx-auto block h-4 w-4 rounded-full border-2 ${i <= step ? "border-gold bg-gold" : "border-parchment bg-surface"}`} />
              <span className={`mt-2 block text-[10px] uppercase tracking-wide sm:text-xs ${i <= step ? "text-ink" : "text-ink-soft"}`}>{label}</span>
            </li>
          ))}
        </ol>
      )}

      {waitingForCustomer && (
        <div className="mt-8 border border-gold/40 bg-gold/5 p-5">
          <p className="font-medium">Is everything right? Confirm and we&apos;ll pack it straight away.</p>
          <p className="mt-1 text-sm text-ink-soft">
            {whatsappConfigured() ? "You can also tap Confirm in our WhatsApp message. " : ""}
            Want to change a size or the address? <a href={wa} className="text-gold-dark underline">WhatsApp us</a> before confirming.
          </p>
          <OrderResponse token={token} canConfirm />
        </div>
      )}
      {order.status === "CONFIRMED" && (
        <div className="mt-8 border border-parchment bg-surface p-5 text-sm">
          <p>Thank you for confirming. You&apos;ll get the courier tracking number by email as soon as it&apos;s dispatched.</p>
          <details className="mt-3 text-ink-soft">
            <summary className="cursor-pointer text-xs uppercase tracking-wider">Changed your mind?</summary>
            <OrderResponse token={token} canConfirm={false} />
          </details>
        </div>
      )}

      {order.status === "SHIPPED" && (
        <div className="mt-8 border border-parchment bg-surface p-5">
          <p className="text-xs uppercase tracking-widest text-gold-dark">Courier</p>
          <p className="mt-1 text-lg font-medium">{courier?.name ?? order.courierName ?? "Our courier"}</p>
          {order.trackingNumber ? (
            <>
              <p className="mt-4 text-xs uppercase tracking-widest text-gold-dark">Tracking number</p>
              <p className="mt-1">
                <CopyNumber value={order.trackingNumber} />
              </p>
              {trackUrl && (
                <div className="mt-4">
                  <a href={trackUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
                    Track on {courier?.name ?? "the courier's site"} ↗
                  </a>
                  {!courier?.deep && <p className="mt-2 text-xs text-ink-soft">Copy the number, then paste it on {courier?.name ?? "the courier"}&apos;s page.</p>}
                </div>
              )}
            </>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">The tracking number will appear here as soon as the courier gives it to us.</p>
          )}
          <p className="mt-4 text-sm text-ink-soft">
            The rider will call you before delivery{cod ? <> – please keep <strong className="text-ink">{formatPrice(order.totalCents)}</strong> ready</> : ""}.
          </p>
        </div>
      )}

      {cancelled && (
        <p className="mt-8 border border-wine/40 bg-wine/5 px-4 py-3 text-sm text-wine">
          This order won&apos;t be delivered. If that&apos;s unexpected or you&apos;d like to order again, <a href={wa} className="underline">WhatsApp us</a>.
        </p>
      )}

      {!cancelled && order.status !== "DELIVERED" && (
        <p className="mt-6 text-sm text-ink-soft">
          Estimated delivery: <span className="font-medium text-ink">{estimatedDelivery(order.createdAt)}</span>
        </p>
      )}

      <ul className="mt-8 divide-y divide-parchment border-y border-parchment">
        {order.items.map((item) => {
          const variant = variantLabel(item.color, item.size);
          const name = variant && item.name.endsWith(` (${variant})`) ? item.name.slice(0, -(variant.length + 3)) : item.name;
          return (
            <li key={item.id} className="flex items-center gap-4 py-4 text-sm">
              <span className="relative block h-20 w-16 shrink-0 overflow-hidden bg-cream-dark">
                <Image src={item.image} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{name}</span>
                {variant && <span className="block text-ink-soft">{variant}</span>}
                <span className="block text-ink-soft">Qty {item.quantity} × {formatPrice(item.priceCents)}</span>
              </span>
              <span className="whitespace-nowrap">{formatPrice(item.priceCents * item.quantity)}</span>
            </li>
          );
        })}
      </ul>
      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex justify-between text-ink-soft"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
        {order.autoDiscountCents > 0 && (
          <div className="flex justify-between text-ink-soft"><dt>{order.autoDiscountName ?? "Discount"}</dt><dd>−{formatPrice(order.autoDiscountCents)}</dd></div>
        )}
        {codeDiscount > 0 && (
          <div className="flex justify-between text-ink-soft"><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt><dd>−{formatPrice(codeDiscount)}</dd></div>
        )}
        <div className="flex justify-between text-ink-soft"><dt>Delivery</dt><dd>{order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents)}</dd></div>
        <div className="flex justify-between border-t border-parchment pt-2 text-base font-medium">
          <dt>{cod ? "Total to pay on delivery" : "Total"}</dt>
          <dd>{formatPrice(order.totalCents)}</dd>
        </div>
      </dl>

      <div className="mt-8 grid gap-6 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-widest text-gold-dark">Delivery address</p>
          <p className="mt-2 leading-relaxed">
            {order.shippingName}
            <br />
            {order.addressLine1}
            {order.addressLine2 ? <><br />{order.addressLine2}</> : null}
            <br />
            {order.city}
            {order.province ? `, ${order.province}` : ""}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-gold-dark">Payment</p>
          <p className="mt-2">{cod ? "Cash on Delivery" : order.paymentMethod === "BANK" ? "Bank transfer" : "Paid online"}</p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <a href={wa} className="btn-outline">Questions? WhatsApp us</a>
        <Link href="/shop" className="btn-outline">Continue shopping</Link>
      </div>
      <p className="mt-6 text-xs text-ink-soft">
        Wrong size? Unworn pieces with tags can be exchanged within {site.exchangeDays} days.
      </p>
    </div>
  );
}
