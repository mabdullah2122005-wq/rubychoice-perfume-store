import Link from "@/components/admin/AdminLink";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice, formatDate, formatOrderNumber } from "@/lib/format";
import PrintButton from "@/components/admin/PrintButton";
import { requireArea } from "@/lib/staff";

export const metadata = { title: "Invoice" };

// Packing slip / invoice to print and put in the parcel (A4 or A5).
export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireArea("orders");
  const { id } = await params;
  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) notFound();

  const subtotal = order.items.reduce((s, i) => s + i.priceCents * i.quantity, 0);
  const number = formatOrderNumber(order.orderNumber);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/admin/orders/${order.id}`} className="text-xs text-ink-soft hover:text-ink">
          ← Back to {number}
        </Link>
        <PrintButton label="Print invoice" />
      </div>

      <article className="mx-auto max-w-[760px] rounded-lg border border-parchment bg-white p-8 text-ink sm:p-12 print:max-w-none print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-ink/15 pb-6">
          <div>
            <p className="font-logo text-2xl tracking-[0.18em]">{site.name.toUpperCase()}</p>
            <p className="mt-1 text-xs text-ink-soft">{site.url.replace(/^https?:\/\//, "")} · WhatsApp {site.whatsapp.display}</p>
          </div>
          <div className="text-right text-sm">
            <p className="text-[11px] uppercase tracking-[0.24em] text-ink-soft">Invoice</p>
            <p className="mt-1 font-mono text-lg font-medium">{number}</p>
            <p className="text-ink-soft">{formatDate(order.createdAt)}</p>
          </div>
        </header>

        <section className="grid gap-6 py-6 text-sm sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-[11px] uppercase tracking-[0.2em] text-ink-soft">Deliver to</p>
            <p className="font-medium">{order.shippingName}</p>
            <p>{order.phone}</p>
            <p>{order.addressLine1}</p>
            {order.addressLine2 && <p>{order.addressLine2}</p>}
            <p>
              {order.city}
              {order.province ? `, ${order.province}` : ""} {order.postalCode}
            </p>
            <p>{order.country}</p>
          </div>
          <div className="sm:text-right">
            <p className="mb-1.5 text-[11px] uppercase tracking-[0.2em] text-ink-soft">Payment</p>
            <p className="font-medium">{order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod}</p>
            {order.paymentMethod === "COD" ? (
              <p className="mt-2 inline-block border-2 border-ink px-3 py-1.5 text-base font-medium">
                Collect {formatPrice(order.totalCents)}
              </p>
            ) : (
              <p className="text-ink-soft">{order.status === "PENDING" ? "Awaiting payment" : "Paid"}</p>
            )}
            {order.courierName && (
              <p className="mt-2 text-ink-soft">
                {order.courierName}
                {order.trackingNumber ? ` · ${order.trackingNumber}` : ""}
              </p>
            )}
          </div>
        </section>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-ink/15 text-left text-[11px] uppercase tracking-[0.16em] text-ink-soft">
              <th className="py-2 font-medium">Item</th>
              <th className="py-2 text-right font-medium">Price</th>
              <th className="py-2 text-right font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-ink/10">
                <td className="py-2.5 pr-3">
                  {item.name}
                  {item.sku && <span className="block font-mono text-[11px] text-ink-soft">SKU {item.sku}</span>}
                </td>
                <td className="py-2.5 text-right tabular-nums">{formatPrice(item.priceCents)}</td>
                <td className="py-2.5 text-right tabular-nums">{item.quantity}</td>
                <td className="py-2.5 text-right tabular-nums">{formatPrice(item.priceCents * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto mt-4 w-full max-w-[280px] space-y-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-soft">Subtotal</dt>
            <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
          </div>
          {order.discountCents > 0 && (
            <div className="flex justify-between">
              <dt className="text-ink-soft">
                Discount
                {order.autoDiscountName || order.couponCode ? ` (${[order.autoDiscountName, order.couponCode].filter(Boolean).join(" + ")})` : ""}
              </dt>
              <dd className="tabular-nums">−{formatPrice(order.discountCents)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-ink-soft">Shipping</dt>
            <dd className="tabular-nums">{order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents)}</dd>
          </div>
          <div className="flex justify-between border-t border-ink/20 pt-2 text-base font-medium">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPrice(order.totalCents)}</dd>
          </div>
        </dl>

        <footer className="mt-10 border-t border-ink/15 pt-5 text-center text-xs leading-relaxed text-ink-soft">
          <p>
            Thank you for shopping with {site.name}. Exchanges on unworn items with tags within {site.exchangeDays} days. Message us on
            WhatsApp {site.whatsapp.display}.
          </p>
        </footer>
      </article>
    </div>
  );
}
