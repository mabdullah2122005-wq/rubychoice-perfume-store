import Link from "@/components/admin/AdminLink";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice, formatOrderNumber } from "@/lib/format";
import { waLink, orderConfirmMessage, orderShippedMessage, tagsOf } from "@/lib/admin-utils";
import { channelOf } from "@/lib/attribution";
import { orderLink } from "@/lib/order-link";
import { courierTrackingUrl } from "@/lib/couriers";
import { whatsappConfigured } from "@/lib/whatsapp-config";
import OrderManager from "@/components/admin/OrderManager";
import WhatsAppPanel from "@/components/admin/WhatsAppPanel";
import OrderTimeline, { type TimelineEvent } from "@/components/admin/OrderTimeline";
import OrderTags from "@/components/admin/OrderTags";
import { PageHeader, Panel, StatusBadge, Pill } from "@/components/admin/ui";
import { can, requireArea } from "@/lib/staff";

export const metadata = { title: "Order" };

const dateTime = (d: Date) =>
  d.toLocaleString("en-PK", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" });

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireArea("orders");
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: { include: { product: { select: { id: true, slug: true } } } },
      user: { select: { id: true } },
      events: { orderBy: { createdAt: "desc" }, take: 100 },
      whatsapp: { orderBy: { createdAt: "asc" }, take: 50 },
    },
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
  const link = orderLink(order);
  const pending = order.status === "PENDING";
  const confirm = pending ? waLink(order.phone, orderConfirmMessage({ ...order, link })) : null;
  const shippedText = order.status === "SHIPPED" ? waLink(order.phone, orderShippedMessage({ ...order, link })) : null;
  const chat = waLink(order.phone);
  const courierUrl = order.trackingNumber ? courierTrackingUrl(order.courierName, order.trackingNumber) : null;
  const waConfigured = whatsappConfigured();
  const customerHref = can(staff, "customers") ? `/admin/customers/${encodeURIComponent(order.email.toLowerCase())}` : null;
  const couponCents = order.discountCents - order.autoDiscountCents;
  const channel = channelOf(order);
  // Orders from before the timeline existed have no CREATED event: show one.
  const events: TimelineEvent[] = order.events.map((e) => ({ id: e.id, kind: e.kind, message: e.message, actor: e.actor, at: dateTime(e.createdAt) }));
  if (!order.events.some((e) => e.kind === "CREATED")) {
    events.push({ id: "placed", kind: "CREATED", message: `Order placed (${order.paymentMethod})`, actor: "customer", at: dateTime(order.createdAt) });
  }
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
            {confirm && !waConfigured && (
              <a href={confirm} target="_blank" rel="noopener noreferrer" className="btn-dark !px-4 !py-2 !text-[10px]">
                Confirm on WhatsApp
              </a>
            )}
            <a href={link} target="_blank" rel="noopener noreferrer" className="btn-outline !px-4 !py-2 !text-[10px]" title="The page the customer sees from their emails">
              Customer view ↗
            </a>
            <Link href={`/admin/orders/${order.id}/invoice`} className="btn-outline !px-4 !py-2 !text-[10px]">
              Print invoice
            </Link>
          </>
        }
      />

      {order.customerNote && (
        <div className="mb-5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="text-[11px] font-medium uppercase tracking-wider text-amber-900">Note from the customer</p>
          <p className="mt-1 whitespace-pre-line">{order.customerNote}</p>
        </div>
      )}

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
                      {item.sku && (
                        <>
                          {" "}· SKU <span className="font-mono text-ink">{item.sku}</span>
                        </>
                      )}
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
              {order.autoDiscountCents > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Automatic discount ({order.autoDiscountName})</dt>
                  <dd className="tabular-nums">−{formatPrice(order.autoDiscountCents)}</dd>
                </div>
              )}
              {couponCents > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
                  <dd className="tabular-nums">−{formatPrice(couponCents)}</dd>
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
                  {pending && order.paymentMethod === "COD" ? (
                    <>
                      <strong className="text-ink">Waiting for the customer to confirm.</strong>{" "}
                      {waConfigured
                        ? "They got a WhatsApp message with Confirm / Cancel buttons; their answer updates this order by itself."
                        : "Message or call them, then set the status to Confirmed."}{" "}
                    </>
                  ) : null}
                  Every change tells the customer by email: <strong className="text-ink">Confirmed</strong> (full order
                  details), <strong className="text-ink">Shipped</strong> (courier + tracking number, also when you add or change
                  the number later), <strong className="text-ink">Delivered</strong> and <strong className="text-ink">Cancelled</strong>.
                  {waConfigured ? " Shipping is also sent on WhatsApp." : ""}
                </p>
                {order.courierName && (
                  <p className="mt-3">
                    Courier: <strong>{order.courierName}</strong>
                    {order.trackingNumber && (
                      <>
                        {" "}· Tracking{" "}
                        {courierUrl ? (
                          <a href={courierUrl} target="_blank" rel="noopener noreferrer" className="font-mono hover:underline">
                            {order.trackingNumber} ↗
                          </a>
                        ) : (
                          <span className="font-mono">{order.trackingNumber}</span>
                        )}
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

          <Panel title="WhatsApp">
            <WhatsAppPanel
              orderId={order.id}
              configured={waConfigured}
              messages={order.whatsapp.map((m) => ({
                id: m.id,
                direction: m.direction,
                kind: m.kind,
                body: m.body,
                status: m.status,
                error: m.error,
                at: dateTime(m.createdAt),
              }))}
              canRequestConfirm={pending && order.paymentMethod === "COD"}
              canSendTracking={order.status === "SHIPPED" && Boolean(order.trackingNumber)}
              manualConfirmHref={confirm}
              manualShippedHref={shippedText}
              chatHref={chat}
            />
          </Panel>

          <Panel title="Timeline">
            <OrderTimeline orderId={order.id} events={events} />
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Customer" action={customerHref ? <Link href={customerHref} className="text-xs text-gold-dark hover:underline">Profile →</Link> : undefined}>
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

          <Panel title="Tags">
            <OrderTags orderId={order.id} initial={tagsOf(order.tags)} />
          </Panel>

          <Panel title="Came from">
            <p className="text-sm font-medium">{channel}</p>
            <dl className="mt-2 space-y-1 text-xs text-ink-soft">
              {order.utmCampaign && (
                <div className="flex gap-2">
                  <dt className="w-20 shrink-0">Campaign</dt>
                  <dd className="min-w-0 break-words text-ink">{order.utmCampaign}</dd>
                </div>
              )}
              {order.utmContent && (
                <div className="flex gap-2">
                  <dt className="w-20 shrink-0">Ad / post</dt>
                  <dd className="min-w-0 break-words text-ink">{order.utmContent}</dd>
                </div>
              )}
              {order.referrer && (
                <div className="flex gap-2">
                  <dt className="w-20 shrink-0">Referrer</dt>
                  <dd className="min-w-0 break-all text-ink">{order.referrer}</dd>
                </div>
              )}
              {order.landingPage && (
                <div className="flex gap-2">
                  <dt className="w-20 shrink-0">First page</dt>
                  <dd className="min-w-0 break-all text-ink">{order.landingPage}</dd>
                </div>
              )}
              {channel === "Direct" && !order.landingPage && <p>No campaign link or referrer (typed the address, a saved link, or an older order).</p>}
            </dl>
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
