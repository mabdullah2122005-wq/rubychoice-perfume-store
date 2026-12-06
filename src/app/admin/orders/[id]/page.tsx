import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice, formatOrderNumber } from "@/lib/format";
import { waLink, orderConfirmMessage } from "@/lib/admin-utils";
import OrderManager from "@/components/admin/OrderManager";
import { PageHeader, Panel, StatusBadge, Pill } from "@/components/admin/ui";

export const metadata = { title: "Order" };

const dateTime = (d: Date) =>
  d.toLocaleString("en-PK", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: { items: { include: { product: { select: { id: true, slug: true } } } }, user: { select: { id: true } } },
  });
  if (!order) notFound();

  const history = await db.order.findMany({
    where: { email: { equals: order.email, mode: "insensitive" } },
    select: { id: true, orderNumber: true, status: true, totalCents: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 6,
  });
  const orderCount = await db.order.count({ where: { email: { equals: order.email, mode: "insensitive" } } });

  const subtotal = order.items.reduce((s, i) => s + i.priceCents * i.quantity, 0);
  const units = order.items.reduce((s, i) => s + i.quantity, 0);
  const confirm = waLink(order.phone, orderConfirmMessage(order));
  const chat = waLink(order.phone);
  const customerHref = `/admin/customers/${encodeURIComponent(order.email.toLowerCase())}`;
  const address = [order.addressLine1, order.addressLine2, `${order.city}${order.province ? `, ${order.province}` : ""} ${order.postalCode}`, order.country]
    .filter(Boolean)
    .join("\n");

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        title={<span className="font-mono text-[1.6rem]">{formatOrderNumber(order.orderNumber)}</span>}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <Pill tone={order.paymentMethod === "COD" ? "neutral" : "good"}>{order.paymentMethod}</Pill>
            <span>Placed {dateTime(order.createdAt)}</span>
          </span>
        }
        actions={
          <>
            {confirm && (order.status === "PENDING" || order.status === "CONFIRMED") && (
              <a href={confirm} target="_blank" rel="noopener noreferrer" className="btn-dark !px-4 !py-2 !text-[10px]">
                Confirm on WhatsApp
              </a>
            )}
            <Link href={`/admin/orders/${order.id}/invoice`} className="btn-outline !px-4 !py-2 !text-[10px]">
              Print invoice
            </Link>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Panel title={`Items · ${units}`} bodyClassName="">
            <ul className="divide-y divide-parchment/70">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-4 px-5 py-3.5">
                  <span className="block h-16 w-12 shrink-0 overflow-hidden rounded bg-cream-dark">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.image} alt="" className="h-full w-full object-cover" />
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    {item.product ? (
                      <Link href={`/admin/products/${item.product.id}/edit`} className="font-medium hover:underline">
                        {item.name}
                      </Link>
                    ) : (
                      <p className="font-medium">{item.name}</p>
                    )}
                    <p className="text-xs text-ink-soft">
                      {formatPrice(item.priceCents)} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-medium tabular-nums">{formatPrice(item.priceCents * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-parchment px-5 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
              </div>
              {order.discountCents > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
                  <dd className="tabular-nums">−{formatPrice(order.discountCents)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-soft">Shipping</dt>
                <dd className="tabular-nums">{order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents)}</dd>
              </div>
              <div className="flex justify-between border-t border-parchment pt-2 text-base font-medium">
                <dt>Total {order.paymentMethod === "COD" ? "(collect on delivery)" : ""}</dt>
                <dd className="tabular-nums">{formatPrice(order.totalCents)}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Fulfilment">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="text-sm">
                <p className="text-ink-soft">
                  Change the status as the order moves. Marking it <strong className="text-ink">Shipped</strong> asks for the
                  courier and tracking number and emails the customer; <strong className="text-ink">Delivered</strong> sends a
                  thank-you email.
                </p>
                {order.courierName && (
                  <p className="mt-3">
                    Courier: <strong>{order.courierName}</strong>
                    {order.trackingNumber && (
                      <>
                        {" "}· Tracking <span className="font-mono">{order.trackingNumber}</span>
                      </>
                    )}
                  </p>
                )}
              </div>
              <OrderManager
                orderId={order.id}
                status={order.status}
                courierName={order.courierName}
                trackingNumber={order.trackingNumber}
              />
            </div>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Customer" action={<Link href={customerHref} className="text-xs text-gold-dark hover:underline">Profile →</Link>}>
            <p className="font-medium">{order.shippingName}</p>
            <p className="mt-1 break-all text-sm">
              <a href={`mailto:${order.email}`} className="hover:underline">{order.email}</a>
            </p>
            {order.phone && (
              <p className="mt-1 text-sm">
                <a href={`tel:${order.phone.replace(/[^\d+]/g, "")}`} className="hover:underline">{order.phone}</a>
              </p>
            )}
            <p className="mt-2 text-xs text-ink-soft">
              {orderCount === 1 ? "First order" : `${orderCount} orders`} · {order.user ? "Has an account" : "Guest checkout"}
            </p>
            {chat && (
              <a href={chat} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs text-emerald-800 hover:underline">
                Message on WhatsApp ↗
              </a>
            )}
          </Panel>

          <Panel title="Shipping address">
            <p className="whitespace-pre-line text-sm leading-relaxed">{order.shippingName}{"\n"}{address}</p>
          </Panel>

          {history.length > 1 && (
            <Panel title="Order history" bodyClassName="">
              <ul className="divide-y divide-parchment/70 text-sm">
                {history.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-2 px-5 py-2.5">
                    {h.id === order.id ? (
                      <span className="font-mono text-xs text-ink-soft">{formatOrderNumber(h.orderNumber)} (this)</span>
                    ) : (
                      <Link href={`/admin/orders/${h.id}`} className="font-mono text-xs hover:underline">
                        {formatOrderNumber(h.orderNumber)}
                      </Link>
                    )}
                    <StatusBadge status={h.status} />
                    <span className="tabular-nums">{formatPrice(h.totalCents)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <p className="px-1 text-[11px] text-ink-soft">Internal id {order.id}</p>
        </div>
      </div>
    </div>
  );
}
