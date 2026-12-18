import Link from "@/components/admin/AdminLink";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice, formatDate, formatOrderNumber } from "@/lib/format";
import { waLink } from "@/lib/admin-utils";
import { PageHeader, Panel, Table, StatusBadge, Stat, Pill, Empty } from "@/components/admin/ui";
import { requireArea } from "@/lib/staff";

export const metadata = { title: "Customer" };

function safeDecode(v: string) {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

export default async function AdminCustomerPage({ params }: { params: Promise<{ email: string }> }) {
  await requireArea("customers");
  const email = safeDecode((await params).email).trim().toLowerCase();
  if (!email.includes("@")) notFound();

  const byEmail = { email: { equals: email, mode: "insensitive" as const } };
  const [orders, user, subscriber, alerts] = await Promise.all([
    db.order.findMany({
      where: byEmail,
      orderBy: { createdAt: "desc" },
      include: { items: { select: { quantity: true } } },
    }),
    db.user.findFirst({
      where: byEmail,
      select: {
        id: true,
        name: true,
        role: true,
        createdAt: true,
        // distinct: the same product hearted on two devices is listed once.
        favourites: {
          select: { product: { select: { id: true, name: true } } },
          distinct: ["productId"],
          orderBy: { createdAt: "desc" },
        },
        reviews: { select: { id: true, rating: true, title: true, product: { select: { name: true } } }, take: 10 },
      },
    }),
    db.newsletterSubscriber.findUnique({ where: { email } }),
    db.stockNotification.findMany({ where: byEmail, select: { id: true, notifiedAt: true, product: { select: { name: true } } } }),
  ]);
  if (orders.length === 0 && !user && !subscriber) notFound();

  const latest = orders[0];
  const name = latest?.shippingName || user?.name || email;
  const phone = latest?.phone ?? "";
  const sales = orders.filter((o) => o.status !== "CANCELLED");
  const spent = sales.reduce((s, o) => s + o.totalCents, 0);
  const wa = waLink(phone, `Assalam o Alaikum ${name.split(" ")[0]}! `);

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/customers", label: "Customers" }}
        title={name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {email}
            {orders.length > 1 && <Pill tone="good">Repeat</Pill>}
            {user && <Pill>Account since {formatDate(user.createdAt)}</Pill>}
            {subscriber && <Pill tone="warn">Subscriber</Pill>}
          </span>
        }
        actions={
          <>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-dark !px-4 !py-2 !text-[10px]">
                WhatsApp
              </a>
            )}
            <a href={`mailto:${email}`} className="btn-outline !px-4 !py-2 !text-[10px]">
              Email
            </a>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total spent" value={formatPrice(spent)} hint="Excludes cancelled" />
        <Stat label="Orders" value={String(orders.length)} hint={`${orders.length - sales.length} cancelled`} />
        <Stat label="Avg order" value={sales.length ? formatPrice(spent / sales.length) : "—"} />
        <Stat label="Customer since" value={orders.length ? formatDate(orders[orders.length - 1].createdAt) : "—"} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <Panel title="Orders" bodyClassName="">
            {orders.length === 0 ? (
              <Empty>No orders yet.</Empty>
            ) : (
              <Table head={["Order", "Date", "Items", "Total", "Status"]}>
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-cream/60">
                    <td>
                      <Link href={`/admin/orders/${o.id}`} className="font-mono text-[13px] font-medium hover:underline">
                        {formatOrderNumber(o.orderNumber)}
                      </Link>
                    </td>
                    <td className="text-ink-soft">{formatDate(o.createdAt)}</td>
                    <td className="text-ink-soft">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td className="font-medium tabular-nums">{formatPrice(o.totalCents)}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Contact">
            <p className="break-all text-sm">{email}</p>
            {phone && <p className="mt-1 text-sm">{phone}</p>}
            {latest && (
              <p className="mt-3 whitespace-pre-line text-sm text-ink-soft">
                {[latest.addressLine1, latest.addressLine2, `${latest.city}${latest.province ? `, ${latest.province}` : ""}`]
                  .filter(Boolean)
                  .join("\n")}
              </p>
            )}
          </Panel>

          {user && user.favourites.length > 0 && (
            <Panel title={`Favourites · ${user.favourites.length}`}>
              <ul className="space-y-1 text-sm">
                {user.favourites.map((w) => (
                  <li key={w.product.id}>
                    <Link href={`/admin/products/${w.product.id}/edit`} className="hover:underline">
                      {w.product.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {alerts.length > 0 && (
            <Panel title="Back-in-stock requests">
              <ul className="space-y-1 text-sm">
                {alerts.map((a) => (
                  <li key={a.id} className="flex justify-between gap-2">
                    <span>{a.product.name}</span>
                    <span className="text-xs text-ink-soft">{a.notifiedAt ? "Emailed" : "Waiting"}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {user && user.reviews.length > 0 && (
            <Panel title="Reviews">
              <ul className="space-y-2 text-sm">
                {user.reviews.map((r) => (
                  <li key={r.id}>
                    <span className="text-gold">{"★".repeat(r.rating)}</span> {r.title}
                    <p className="text-xs text-ink-soft">{r.product.name}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
