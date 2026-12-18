import Link from "@/components/admin/AdminLink";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { collections } from "@/lib/collections";
import { getCustomers } from "@/lib/admin-data";
import { waNumber } from "@/lib/admin-utils";
import { emailConfigured } from "@/lib/newsletter";
import { PageHeader, Panel, Stat, Pill } from "@/components/admin/ui";
import UtmBuilder from "@/components/admin/UtmBuilder";
import CampaignComposer from "@/components/admin/CampaignComposer";
import PixelSettingsForm from "@/components/admin/PixelSettingsForm";
import { getStoreSettings } from "@/lib/settings";
import { formatDate } from "@/lib/format";
import { can, requireArea } from "@/lib/staff";

export const metadata = { title: "Marketing" };

const DOWNLOADS = [
  { kind: "audience", label: "Ad audience (Meta · Google · TikTok)", note: "Buyers + subscribers: email, phone, name, city, lifetime value" },
  { kind: "customers", label: "All customers", note: "Orders, spend, last order, phone" },
  { kind: "subscribers", label: "Newsletter subscribers", note: "Email + date joined" },
];

export default async function AdminMarketingPage() {
  const user = await requireArea("marketing");
  const [customers, subscriberCount, activeCoupons, settings, campaigns] = await Promise.all([
    getCustomers(),
    db.newsletterSubscriber.count(),
    db.coupon.count({ where: { active: true, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] } }),
    getStoreSettings(),
    db.emailCampaign.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  const buyers = customers.filter((c) => c.orders > 0);
  const reachable = buyers.filter((c) => waNumber(c.phone)).length;
  const repeat = buyers.filter((c) => c.orders > 1).length;
  const lapsedBefore = Date.now() - 60 * 24 * 60 * 60 * 1000;
  const lapsed = buyers.filter((c) => c.lastOrder && c.lastOrder.getTime() < lapsedBefore).length;

  const pages = [
    { label: "Home page", path: "/" },
    { label: "Shop all", path: "/shop" },
    { label: "New in", path: "/shop?sort=new" },
    ...collections.map((c) => ({ label: c.label, path: `/shop/${c.slug}` })),
  ];

  return (
    <div>
      <PageHeader
        title="Marketing"
        subtitle="Reach customers again, build ad audiences, and track every campaign link."
        actions={
          can(user, "discounts") ? (
            <Link href="/admin/coupons" className="btn-outline !px-4 !py-2 !text-[10px]">
              Discount codes ({activeCoupons} active)
            </Link>
          ) : undefined
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Subscribers" value={String(subscriberCount)} hint="Can receive email campaigns" />
        <Stat label="On WhatsApp" value={String(reachable)} hint="Buyers with a mobile number" />
        <Stat label="Repeat buyers" value={String(repeat)} hint="Best audience for lookalikes" href={can(user, "customers") ? "/admin/customers?segment=repeat" : undefined} />
        <Stat label="Lapsed 60d+" value={String(lapsed)} hint="Win them back with a code" href={can(user, "customers") ? "/admin/customers?segment=lapsed" : undefined} />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Panel title="Campaign link builder" className="lg:col-span-3">
          <p className="mb-4 text-sm text-ink-soft">
            Use a tagged link in every ad, bio, story and influencer post so you can see which one brings sales.
          </p>
          <UtmBuilder siteUrl={site.url} pages={pages} />
        </Panel>

        <Panel title="Ad audiences & exports" className="lg:col-span-2" bodyClassName="">
          <ul className="divide-y divide-parchment/70">
            {DOWNLOADS.map((d) => (
              <li key={d.kind} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{d.label}</p>
                  <p className="text-xs text-ink-soft">{d.note}</p>
                </div>
                <a href={`/api/admin/export/${d.kind}`} className="btn-outline shrink-0 !px-3 !py-1.5 !text-[10px]">
                  CSV
                </a>
              </li>
            ))}
          </ul>
          <div className="border-t border-parchment px-5 py-4 text-xs leading-relaxed text-ink-soft">
            <p className="mb-1.5 font-medium text-ink">Make a lookalike audience on Meta</p>
            <ol className="list-decimal space-y-1 pl-4">
              <li>Download the <strong>Ad audience</strong> CSV.</li>
              <li>Meta Ads Manager → Audiences → Create → Custom audience → Customer list → upload it.</li>
              <li>Create → Lookalike → pick that list → Pakistan → 1%.</li>
              <li>Target your ads at the lookalike. Google Ads (Customer Match) and TikTok accept the same file.</li>
            </ol>
          </div>
        </Panel>

        <Panel title="Email campaign" className="lg:col-span-5" action={<Pill tone={emailConfigured() ? "good" : "warn"}>{emailConfigured() ? "Email connected" : "Email not set up"}</Pill>}>
          <CampaignComposer subscribers={subscriberCount} configured={emailConfigured()} adminEmail={user.email} />
        </Panel>

        <Panel title="Sent campaigns" className="lg:col-span-5" bodyClassName="">
          {campaigns.length === 0 ? (
            <p className="px-5 py-6 text-sm text-ink-soft">No campaigns sent yet. Each send is listed here with how many it reached.</p>
          ) : (
            <ul className="divide-y divide-parchment/70">
              {campaigns.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.subject}</p>
                    <p className="text-xs text-ink-soft">
                      {formatDate(c.createdAt)} · by {c.sentBy || "—"}
                    </p>
                  </div>
                  <p className="text-xs text-ink-soft">
                    <span className="text-ink">{c.sent}</span> of {c.recipients} delivered
                    {c.failed > 0 && <span className="text-wine"> · {c.failed} failed</span>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Tracking pixels" className="lg:col-span-5">
          <p className="mb-4 max-w-3xl text-xs leading-relaxed text-ink-soft">
            Pixels let Meta, Google and TikTok see page views, add-to-carts and purchases, so they can optimise your ads for sales and
            show return on ad spend. Paste an ID to switch one on. They run on the storefront only, and not while you or your staff are
            signed in (so your own browsing doesn&apos;t count): test them in a private window.
          </p>
          <PixelSettingsForm initial={{ metaPixelId: settings.metaPixelId, ga4Id: settings.ga4Id, tiktokPixelId: settings.tiktokPixelId }} />
        </Panel>
      </div>
    </div>
  );
}
