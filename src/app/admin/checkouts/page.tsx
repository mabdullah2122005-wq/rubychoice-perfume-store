import Link from "@/components/admin/AdminLink";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice, formatOrderNumber } from "@/lib/format";
import { waLink } from "@/lib/admin-utils";
import { param, type SearchParams } from "@/lib/admin-data";
import { emailConfigured } from "@/lib/newsletter";
import { DRAFT_RETENTION_DAYS, abandonedWhere, draftItems, recoverUrl } from "@/lib/checkout-drafts";
import { requireArea } from "@/lib/staff";
import { PageHeader, Panel, Stat, Empty, Pill } from "@/components/admin/ui";
import ReminderActions from "@/components/admin/ReminderActions";
import DeleteButton from "@/components/admin/DeleteButton";

export const metadata = { title: "Abandoned checkouts" };

const DAY = 24 * 60 * 60 * 1000;
const VIEWS = [
  { key: "open", label: "To follow up" },
  { key: "recovered", label: "Recovered" },
];

const ago = (d: Date) => {
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 60) return `${Math.max(mins, 1)}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
};

export default async function AbandonedCheckoutsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireArea("orders");
  const view = param(await searchParams, "view") === "recovered" ? "recovered" : "open";
  const since = new Date(Date.now() - 30 * DAY);

  // Privacy: details of people who never ordered aren't kept for long.
  await db.checkoutDraft.deleteMany({ where: { updatedAt: { lt: new Date(Date.now() - DRAFT_RETENTION_DAYS * DAY) } } });

  const recoveredWhere: Prisma.CheckoutDraftWhereInput = { recoveredAt: { gte: since }, remindedAt: { not: null } };
  const [drafts, open, recovered] = await Promise.all([
    db.checkoutDraft.findMany({
      where: view === "open" ? abandonedWhere(30) : recoveredWhere,
      orderBy: { updatedAt: "desc" },
      take: 100,
    }),
    db.checkoutDraft.aggregate({ where: abandonedWhere(30), _count: true, _sum: { subtotalCents: true } }),
    db.checkoutDraft.findMany({ where: recoveredWhere, select: { orderId: true } }),
  ]);
  const remindedOpen = await db.checkoutDraft.count({ where: { ...abandonedWhere(30), remindedAt: { not: null } } });
  const recoveredOrderIds = recovered.map((r) => r.orderId).filter((x): x is string => Boolean(x));
  const [recoveredSales, orderNumbers] = await Promise.all([
    recoveredOrderIds.length
      ? db.order.aggregate({ where: { id: { in: recoveredOrderIds }, status: { not: "CANCELLED" } }, _sum: { totalCents: true } })
      : null,
    db.order.findMany({
      where: { id: { in: drafts.map((d) => d.orderId).filter((x): x is string => Boolean(x)) } },
      select: { id: true, orderNumber: true },
    }),
  ]);
  const orderNo = new Map(orderNumbers.map((o) => [o.id, o.orderNumber]));
  const reminded = remindedOpen + recovered.length;
  const email = emailConfigured();

  return (
    <div>
      <PageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        title="Abandoned checkouts"
        subtitle="Shoppers who typed their email or phone at checkout but didn't order. A friendly reminder brings many of them back."
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Abandoned · 30 days" value={String(open._count)} hint="Not ordered yet" />
        <Stat label="Value left in carts" value={formatPrice(open._sum.subtotalCents ?? 0)} hint="Before discounts and shipping" />
        <Stat label="Reminded" value={String(reminded)} hint="WhatsApp or email" />
        <Stat
          label="Recovered sales"
          value={formatPrice(recoveredSales?._sum.totalCents ?? 0)}
          hint={reminded ? `${recovered.length} of ${reminded} reminded came back` : "After a reminder"}
        />
      </div>

      <Panel bodyClassName="">
        <div className="flex gap-1 overflow-x-auto border-b border-parchment px-3 pt-3">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              href={v.key === "open" ? "/admin/checkouts" : `/admin/checkouts?view=${v.key}`}
              className={`whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1.5 text-[13px] transition ${
                view === v.key ? "border-ink font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink"
              }`}
            >
              {v.label}
            </Link>
          ))}
        </div>

        {drafts.length === 0 ? (
          <Empty>
            {view === "open"
              ? "Nothing to follow up. Checkouts appear here an hour after a shopper leaves without ordering."
              : "No recovered checkouts in the last 30 days yet."}
          </Empty>
        ) : (
          <ul className="divide-y divide-parchment/70">
            {drafts.map((d) => {
              const items = draftItems(d.items);
              const units = items.reduce((s, i) => s + i.quantity, 0);
              const first = d.name.trim().split(/\s+/)[0] || "there";
              const summary = items.length === 1 ? items[0].name : `${items[0]?.name ?? "your picks"} and ${items.length - 1} more`;
              const wa = d.phone
                ? waLink(
                    d.phone,
                    `Hi ${first}, this is ${site.name}. You left ${summary} in your cart, and we've saved it for you: ${recoverUrl(d.token, "whatsapp")}\n\nNeed help with sizing or delivery? Just reply here.`
                  )
                : null;
              return (
                <li key={d.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{d.name || "No name yet"}</span>
                      {d.recoveredAt ? (
                        <Pill tone="good">
                          Ordered{d.orderId && orderNo.has(d.orderId) ? ` ${formatOrderNumber(orderNo.get(d.orderId)!)}` : ""}
                        </Pill>
                      ) : d.remindedAt ? (
                        <Pill>Reminded {ago(d.remindedAt)}</Pill>
                      ) : (
                        <Pill tone="warn">Not contacted</Pill>
                      )}
                    </p>
                    <p className="mt-0.5 break-all text-xs text-ink-soft">
                      {[d.email, d.phone, d.city].filter(Boolean).join(" · ")} · left {ago(d.updatedAt)}
                    </p>
                    <p className="mt-1.5 text-xs">
                      {units} item{units === 1 ? "" : "s"}: {items.map((i) => `${i.name}${i.quantity > 1 ? ` ×${i.quantity}` : ""}`).join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end sm:gap-1.5">
                    <p className="font-medium">{formatPrice(d.subtotalCents)}</p>
                    {d.recoveredAt ? (
                      d.orderId && (
                        <Link href={`/admin/orders/${d.orderId}`} className="text-xs uppercase tracking-wider text-gold-dark hover:underline">
                          Open order
                        </Link>
                      )
                    ) : (
                      <div className="flex items-start gap-4">
                        <ReminderActions
                          draftId={d.id}
                          whatsappHref={wa}
                          canEmail={email && Boolean(d.email) && !d.remindedAt}
                          emailReason={!email ? "Email sending isn't set up" : !d.email ? "No email address" : "Already reminded"}
                        />
                        <DeleteButton url={`/api/admin/checkouts/${d.id}`} confirmText={`Remove ${d.name || "this checkout"} from the list?`} label="Remove" />
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <p className="mt-3 px-1 text-[11px] text-ink-soft">
        Saved checkouts are deleted automatically after {DRAFT_RETENTION_DAYS} days. Reminder links restore the cart at today&apos;s prices.
      </p>
    </div>
  );
}
