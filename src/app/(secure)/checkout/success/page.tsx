import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/db";
import { formatPrice, formatOrderNumber, estimatedDelivery } from "@/lib/format";
import { site } from "@/lib/site";
import { variantLabel } from "@/lib/catalog";
import { whatsappConfigured } from "@/lib/whatsapp-config";
import ClearCartOnSuccess from "@/components/ClearCartOnSuccess";
import PurchaseTracker from "@/components/PurchaseTracker";

function mask(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "your email";
  return `${local.slice(0, 2)}•••@${domain}`;
}

const STEPS = ["Order placed", "Confirmed", "Shipped", "Delivered"];
const STEPS_DONE: Record<string, number> = { PENDING: 1, CONFIRMED: 2, PAID: 2, SHIPPED: 3, DELIVERED: 4 };

const WhatsAppIcon = ({ size = 20 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.01c-.24.68-1.42 1.32-1.96 1.37-.5.05-.98.24-3.3-.69-2.79-1.1-4.56-3.96-4.7-4.14-.14-.18-1.12-1.49-1.12-2.85 0-1.35.71-2.02.96-2.3.25-.27.55-.34.73-.34.18 0 .37 0 .53.01.17.01.4-.06.62.48.24.56.8 1.93.87 2.07.07.14.12.3.02.48-.09.18-.14.3-.28.46-.14.16-.29.36-.42.48-.14.14-.28.29-.12.57.16.27.72 1.19 1.55 1.93 1.07.95 1.97 1.25 2.25 1.39.28.14.44.12.6-.07.16-.18.69-.81.88-1.08.18-.28.37-.23.62-.14.25.09 1.6.76 1.87.9.28.14.46.21.53.32.07.12.07.66-.17 1.34z" />
  </svg>
);

export const metadata = { title: "Thank you for your order", robots: { index: false, follow: false } };

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const sessionId = typeof params.session_id === "string" ? params.session_id : null;
  const orderId = typeof params.order === "string" ? params.order : null;

  // Orders are looked up only by unguessable identifiers (cuid / Stripe
  // session id) and only non-sensitive fields are shown (no street address).
  const order = sessionId
    ? await db.order.findUnique({
        where: { stripeSessionId: sessionId },
        include: { items: true },
      })
    : orderId
      ? await db.order.findUnique({
          where: { id: orderId },
          include: { items: true },
        })
      : null;

  // A wrong or cut-off link: there is no order to confirm (and the bag stays).
  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-4xl">We couldn&apos;t find that order</h1>
        <p className="mt-4 text-ink-soft">
          If you have just ordered, your order number is in your confirmation email. You can
          look the order up with it.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/track" className="btn-primary">
            Track my order
          </Link>
          <Link href="/shop" className="btn-outline">
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  const code = formatOrderNumber(order.orderNumber);
  const firstName = order.shippingName.trim().split(/\s+/)[0] || "";
  const isCod = order.paymentMethod === "COD";
  const isBank = order.paymentMethod === "BANK";
  const cancelled = order.status === "CANCELLED";
  // COD orders wait for the customer's yes (the WhatsApp buttons or the email link).
  const awaitingYes = isCod && order.status === "PENDING";
  const done = STEPS_DONE[order.status] ?? 1;
  const whatsappOn = whatsappConfigured();
  const phone = order.phone || "your number";

  return (
    <div className="mx-auto max-w-2xl px-4 pb-20 pt-12 sm:pt-16">
      {!cancelled && <ClearCartOnSuccess orderId={order.id} />}
      {!cancelled && (
        <PurchaseTracker
          orderId={order.id}
          valueCents={order.totalCents}
          items={order.items.map((i) => ({ id: i.productId ?? i.id, name: i.name, priceCents: i.priceCents, quantity: i.quantity }))}
        />
      )}

      <div className="text-center">
        <span
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${cancelled ? "bg-cream-dark text-ink-soft" : "bg-gold text-white"}`}
          aria-hidden="true"
        >
          {cancelled ? (
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          )}
        </span>
        <p className="mt-6 text-[11px] uppercase tracking-[0.3em] text-gold-dark">Order {code}</p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl">
          {cancelled ? "Order cancelled" : firstName ? `Thank you, ${firstName}!` : "Thank you!"}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-ink-soft">
          {cancelled
            ? "This order was cancelled and will not be delivered. Message us if you have a question."
            : isBank
              ? "Your order is reserved. Transfer the total below and we'll pack it as soon as the payment arrives."
              : awaitingYes
                ? `Your order has been placed. Thank you for shopping with ${site.name}.`
                : `Your order is confirmed. Thank you for shopping with ${site.name}.`}
        </p>
      </div>

      {/* The next step: the customer's yes on WhatsApp. */}
      {awaitingYes && (
        <div className="mt-8 rounded-[3px] border border-[#25D366]/50 bg-[#25D366]/[0.06] p-5 sm:p-6">
          <div className="flex gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white">
              <WhatsAppIcon size={22} />
            </span>
            <div className="text-sm">
              {whatsappOn ? (
                <>
                  <p className="text-base font-medium">Confirm your order on WhatsApp</p>
                  <p className="mt-1.5 leading-relaxed text-ink-soft">
                    We&apos;ve sent a message from <span className="font-medium text-ink">RUBY CHOICE</span> to{" "}
                    <span className="font-medium text-ink">{phone}</span> with your order details. Tap{" "}
                    <span className="font-medium text-ink">Confirm order</span> in it and we&apos;ll pack your parcel
                    straight away.
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                    Changed your mind? Tap <span className="font-medium text-ink">Cancel order</span> in the same message.
                    If the message doesn&apos;t arrive, we&apos;ll call you to confirm.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-base font-medium">We&apos;ll confirm your order with you</p>
                  <p className="mt-1.5 leading-relaxed text-ink-soft">
                    Our team will send a WhatsApp message or call{" "}
                    <span className="font-medium text-ink">{phone}</span> to confirm your order, then we pack your
                    parcel straight away.
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                    You can also confirm it with the button in your order email.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Where the order is now. */}
      {!cancelled && (
        <ol className="mt-8 grid grid-cols-4 text-center text-[11px] text-ink-soft" aria-label="Order progress">
          {STEPS.map((step, i) => {
            const reached = i < done;
            return (
              <li key={step} className="relative">
                {i > 0 && (
                  <span
                    className={`absolute right-1/2 top-[9px] h-px w-full ${i < done ? "bg-gold" : "bg-parchment"}`}
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`relative mx-auto flex h-5 w-5 items-center justify-center rounded-full border ${
                    reached ? "border-gold bg-gold text-white" : i === done ? "border-gold bg-cream" : "border-parchment bg-cream"
                  }`}
                  aria-hidden="true"
                >
                  {reached && (
                    <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="m5 12.5 4.5 4.5L19 7.5" />
                    </svg>
                  )}
                </span>
                <span className={`mt-2 block ${reached || i === done ? "text-ink" : ""}`}>
                  {step}
                  <span className="sr-only">{reached ? " (done)" : i === done ? " (next)" : ""}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {isBank && !cancelled && (
        <div className="mt-8 rounded-[3px] border border-gold/40 bg-gold/10 p-5 text-sm">
          <p className="font-medium">Bank transfer details</p>
          <dl className="mt-3 space-y-1.5">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Amount</dt>
              <dd className="font-medium">{formatPrice(order.totalCents)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Account title</dt>
              <dd>{site.bank.title}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Bank</dt>
              <dd>{site.bank.bank}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">IBAN</dt>
              <dd className="font-mono text-xs">{site.bank.iban}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Reference</dt>
              <dd className="font-mono text-xs">{code}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-ink-soft">
            Please send your payment screenshot to WhatsApp{" "}
            <a
              href={`https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(`Payment for order ${code}`)}`}
              className="text-gold-dark underline"
            >
              {site.whatsapp.display}
            </a>{" "}
            with the reference above. We ship as soon as the transfer clears.
          </p>
        </div>
      )}

      {/* Order details */}
      <div className="card-panel mt-8 divide-y divide-parchment text-sm">
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-ink-soft">Contact</p>
            <p className="mt-1">{order.phone}</p>
            <p className="text-ink-soft">{mask(order.email)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-widest text-ink-soft">Delivering to</p>
            <p className="mt-1">{order.shippingName}</p>
            <p className="text-ink-soft">{[order.city, order.province].filter(Boolean).join(", ")}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-widest text-ink-soft">Payment</p>
            {isCod ? (
              <>
                <p className="mt-1">Cash on Delivery</p>
                {!cancelled && (
                  <p className="text-ink-soft">
                    Keep <span className="font-medium text-ink">{formatPrice(order.totalCents)}</span> ready for the rider
                  </p>
                )}
              </>
            ) : (
              <p className="mt-1">
                {isBank ? "Bank transfer" : order.paymentMethod === "PAYFAST" ? "PayFast" : "Card"}
                {order.status === "PENDING" && !isBank && (
                  <span className="block text-ink-soft">Payment is being confirmed; this page updates shortly.</span>
                )}
              </p>
            )}
          </div>
          {!cancelled && (
            <div>
              <p className="text-[11px] uppercase tracking-widest text-ink-soft">Estimated delivery</p>
              <p className="mt-1">{estimatedDelivery(order.createdAt)}</p>
              <p className="text-ink-soft">The rider calls before delivery</p>
            </div>
          )}
        </div>

        <ul className="divide-y divide-parchment px-5">
          {order.items.map((item) => {
            const variant = variantLabel(item.color, item.size);
            const named = !variant || item.name.endsWith(`(${variant})`);
            return (
              <li key={item.id} className="flex items-center gap-3 py-3">
                <span className="relative block h-14 w-11 shrink-0 overflow-hidden border border-parchment bg-cream-dark">
                  <Image src={item.image} alt="" fill sizes="44px" className="object-cover" />
                </span>
                <span className="flex-1">
                  {item.name}
                  {!named && <span className="block text-xs text-ink-soft">{variant}</span>}
                  {item.quantity > 1 && <span className="block text-xs text-ink-soft">Quantity {item.quantity}</span>}
                </span>
                <span>{formatPrice(item.priceCents * item.quantity)}</span>
              </li>
            );
          })}
        </ul>

        <div className="space-y-2 p-5">
          <div className="flex justify-between text-ink-soft">
            <span>Delivery</span>
            <span>{order.shippingCents > 0 ? formatPrice(order.shippingCents) : "Free"}</span>
          </div>
          {order.autoDiscountCents > 0 && (
            <div className="flex justify-between text-ink-soft">
              <span>{order.autoDiscountName ?? "Discount"}</span>
              <span>−{formatPrice(order.autoDiscountCents)}</span>
            </div>
          )}
          {order.discountCents - order.autoDiscountCents > 0 && (
            <div className="flex justify-between text-ink-soft">
              <span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</span>
              <span>−{formatPrice(order.discountCents - order.autoDiscountCents)}</span>
            </div>
          )}
          <div className="flex items-baseline justify-between border-t border-parchment pt-3">
            <span className="font-medium">{isCod && !cancelled ? "Total to pay on delivery" : "Total"}</span>
            <span className="text-lg font-medium">{formatPrice(order.totalCents)}</span>
          </div>
        </div>
      </div>

      {!cancelled && (
        <p className="mt-5 text-center text-xs leading-relaxed text-ink-soft">
          We&apos;ve emailed your order details to {mask(order.email)}. Keep your order number{" "}
          <span className="font-medium text-ink">{code}</span> to{" "}
          <Link href="/track" className="text-gold-dark underline">track your order</Link> any time.
        </p>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href="/shop" className="btn-primary">
          Continue shopping
        </Link>
        <Link href="/track" className="btn-outline">
          Track my order
        </Link>
      </div>
      <p className="mt-6 text-center text-xs text-ink-soft">
        Need help with your order? <Link href="/contact" className="text-gold-dark underline">Contact us</Link>
      </p>
    </div>
  );
}
