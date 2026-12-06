import { db } from "@/lib/db";
import { formatPrice, formatDate } from "@/lib/format";
import CouponForm from "@/components/admin/CouponForm";
import CouponActions from "@/components/admin/CouponActions";
import AutoDiscountForm from "@/components/admin/AutoDiscountForm";
import { ruleValueLabel } from "@/lib/auto-discount-rules";
import { PageHeader } from "@/components/admin/ui";
import { requireArea } from "@/lib/staff";

export const metadata = { title: "Discounts" };

export default async function AdminCouponsPage() {
  await requireArea("discounts");
  const [coupons, autos] = await Promise.all([
    db.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    db.automaticDiscount.findMany({ orderBy: { createdAt: "desc" } }),
  ]);
  const now = Date.now();
  const autoStatus = (a: (typeof autos)[number]) =>
    !a.active ? "Off" : a.endsAt && a.endsAt.getTime() <= now ? "Ended" : a.startsAt && a.startsAt.getTime() > now ? "Scheduled" : "Live";

  return (
    <div className="space-y-10">
      <div>
        <PageHeader
          title="Discounts"
          subtitle={`${coupons.length} code${coupons.length === 1 ? "" : "s"}. Share them in ads, WhatsApp status, influencer posts or an email campaign.`}
        />
        {coupons.length === 0 ? (
          <p className="text-sm text-ink-soft">
            No codes yet — create one below and share it in your WhatsApp status
            or newsletter.
          </p>
        ) : (
          <div className="card-panel overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-parchment text-left text-xs uppercase tracking-widest text-ink-soft">
                  <th className="p-3">Code</th>
                  <th className="p-3">Discount</th>
                  <th className="p-3">Min order</th>
                  <th className="p-3">Used</th>
                  <th className="p-3">Expires</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => {
                  const expired = c.expiresAt !== null && c.expiresAt.getTime() < Date.now();
                  const exhausted = c.maxUses !== null && c.usedCount >= c.maxUses;
                  return (
                    <tr key={c.id} className="border-b border-parchment/60">
                      <td className="p-3 font-mono font-medium">{c.code}</td>
                      <td className="p-3">
                        {c.kind === "PERCENT" ? `${c.value}% off` : `${formatPrice(c.value)} off`}
                      </td>
                      <td className="p-3">
                        {c.minSubtotalCents > 0 ? formatPrice(c.minSubtotalCents) : "—"}
                      </td>
                      <td className="p-3">
                        {c.usedCount}
                        {c.maxUses !== null ? ` / ${c.maxUses}` : ""}
                      </td>
                      <td className="p-3">{c.expiresAt ? formatDate(c.expiresAt) : "Never"}</td>
                      <td className={`p-3 text-xs uppercase tracking-wide ${!c.active || expired || exhausted ? "text-wine" : ""}`}>
                        {!c.active ? "Off" : expired ? "Expired" : exhausted ? "Used up" : "Live"}
                      </td>
                      <td className="p-3">
                        <CouponActions couponId={c.id} code={c.code} active={c.active} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CouponForm />

      <div>
        <h2 className="mb-1 font-serif text-2xl">Automatic discounts</h2>
        <p className="mb-4 max-w-2xl text-sm text-ink-soft">
          Applied in the cart without a code, e.g. &ldquo;Buy 2, save 10%&rdquo;. Great for raising the average order. Only the best one applies to an order.
        </p>
        {autos.length > 0 && (
          <div className="card-panel mb-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-parchment text-left text-xs uppercase tracking-widest text-ink-soft">
                  <th className="p-3">Name</th>
                  <th className="p-3">Discount</th>
                  <th className="p-3">When</th>
                  <th className="p-3">Dates</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {autos.map((a) => {
                  const status = autoStatus(a);
                  const when = [a.minQuantity > 0 ? `${a.minQuantity}+ items` : null, a.minSubtotalCents > 0 ? `${formatPrice(a.minSubtotalCents)}+ order` : null]
                    .filter(Boolean)
                    .join(" and ");
                  return (
                    <tr key={a.id} className="border-b border-parchment/60">
                      <td className="p-3">
                        <span className="font-medium">{a.name}</span>
                        {a.combinesWithCoupons && <span className="block text-[11px] text-ink-soft">Codes allowed on top</span>}
                      </td>
                      <td className="p-3">{ruleValueLabel(a)}</td>
                      <td className="p-3">{when}</td>
                      <td className="p-3 text-xs text-ink-soft">
                        {a.startsAt || a.endsAt ? `${a.startsAt ? formatDate(a.startsAt) : "Now"} – ${a.endsAt ? formatDate(a.endsAt) : "no end"}` : "Always"}
                      </td>
                      <td className={`p-3 text-xs uppercase tracking-wide ${status === "Live" ? "" : "text-wine"}`}>{status}</td>
                      <td className="p-3">
                        <CouponActions
                          couponId={a.id}
                          code={a.name}
                          active={a.active}
                          baseUrl="/api/admin/auto-discounts"
                          deleteText={`Delete “${a.name}”? Past orders keep their discount.`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <AutoDiscountForm />
      </div>
    </div>
  );
}
