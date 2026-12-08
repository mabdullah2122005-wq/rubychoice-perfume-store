import { db } from "@/lib/db";
import { requireArea } from "@/lib/staff";
import { getFinanceSettings, SALE_STATUSES } from "@/lib/finance";
import { PageHeader, Panel } from "@/components/admin/ui";
import FinanceSettingsForm from "@/components/admin/finance/FinanceSettingsForm";
import ProductCostEditor from "@/components/admin/finance/ProductCostEditor";

export const metadata = { title: "Finance settings" };

export default async function FinanceSettingsPage() {
  await requireArea("owner");
  const [settings, products, sold] = await Promise.all([
    getFinanceSettings(),
    db.product.findMany({ orderBy: [{ published: "desc" }, { name: "asc" }], select: { id: true, name: true, priceCents: true, costCents: true } }),
    db.orderItem.groupBy({ by: ["productId"], where: { order: { status: { in: SALE_STATUSES } } }, _sum: { quantity: true } }),
  ]);
  const soldOf = new Map(sold.map((s) => [s.productId, s._sum.quantity ?? 0]));
  const missing = products.filter((p) => p.costCents === null).length;

  return (
    <div className="space-y-6">
      <PageHeader back={{ href: "/admin/finance", label: "Finance" }} title="Finance settings" subtitle="Only the owner can change these." />

      <FinanceSettingsForm initial={{ profitMethod: settings.profitMethod, openingCashCents: settings.openingCashCents, budgets: settings.budgets }} />

      <div id="costs" className="scroll-mt-20">
        <Panel
          title="Cost price of each product"
          action={<span className="text-xs text-ink-soft">{missing ? `${missing} not set` : "All set ✓"}</span>}
          bodyClassName=""
        >
          <p className="border-b border-parchment px-5 py-3 text-xs leading-relaxed text-ink-soft">
            What one piece costs the business to buy (or make). Shoppers never see it. It shows the profit on each product, and it&apos;s needed for
            the &ldquo;Accurate&rdquo; profit method. When a month&apos;s report is sent, that month&apos;s costs are locked, so later changes don&apos;t alter old months.
          </p>
          <ProductCostEditor products={products.map((p) => ({ ...p, sold: soldOf.get(p.id) ?? 0 }))} />
        </Panel>
      </div>

      <Panel title="Automatic emails">
        <ul className="space-y-2 text-sm">
          <li>
            <b>Instantly:</b> new orders, expenses, partner money, share changes, low stock, cancellations, and store on/off.
          </li>
          <li>
            <b>Every morning (8 am):</b> a summary of yesterday for each partner.
          </li>
          <li>
            <b>On the 1st of each month:</b> last month&apos;s report with a spreadsheet attached.
          </li>
        </ul>
        <p className="mt-3 text-[11px] text-ink-soft">Each partner chooses which of these they get on the Partners page.</p>
      </Panel>
    </div>
  );
}
