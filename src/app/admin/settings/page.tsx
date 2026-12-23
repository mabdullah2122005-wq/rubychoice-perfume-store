import Link from "@/components/admin/AdminLink";
import { getStoreSettings, storefrontClosed } from "@/lib/settings";
import SettingsForm from "@/components/admin/SettingsForm";
import { requireArea } from "@/lib/staff";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { whatsappConfigured } from "@/lib/whatsapp-config";

export const metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  await requireArea("owner");
  const settings = await getStoreSettings();
  const closed = storefrontClosed(settings);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[1.75rem] leading-tight sm:text-3xl">Store settings</h1>
        <span
          className={`rounded-full px-3 py-1 text-xs font-medium uppercase tracking-widest ${
            closed ? "bg-wine text-cream" : "bg-ink text-cream"
          }`}
        >
          {closed
            ? settings.mode === "MAINTENANCE"
              ? "Visitors see: maintenance"
              : "Visitors see: launching soon"
            : "Store is live"}
        </span>
      </div>

      <p className="mb-8 max-w-2xl text-sm text-ink-soft">
        Control what visitors see. As an admin you always see the real store —
        open a private/incognito window to preview the cover page exactly as
        visitors do, or{" "}
        <Link href="/" className="text-gold-dark underline">
          browse the storefront
        </Link>
        .
      </p>

      <SettingsForm
        initial={{
          mode: settings.mode,
          coverTitle: settings.coverTitle,
          coverMessage: settings.coverMessage,
          launchAt: settings.launchAt ? settings.launchAt.toISOString() : null,
          announcement: settings.announcement,
        }}
      />

      <MessagingStatus />
    </div>
  );
}

/** Read-only: are order emails and WhatsApp connected? (Keys live in Vercel.) */
async function MessagingStatus() {
  const wa = whatsappConfigured();
  const [lastOut, lastIn] = await Promise.all([
    db.whatsAppMessage.findFirst({ where: { direction: "OUT" }, orderBy: { createdAt: "desc" }, select: { createdAt: true, status: true } }),
    db.whatsAppMessage.findFirst({ where: { direction: "IN" }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
  ]);
  const when = (d: Date) => d.toLocaleString("en-PK", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" });
  const rows: { label: string; ok: boolean; text: string }[] = [
    {
      label: "Order emails",
      ok: Boolean(process.env.RESEND_API_KEY),
      text: process.env.RESEND_API_KEY
        ? "On: order received, confirmed, shipped with tracking number, delivered and cancelled emails go out by themselves."
        : "Off: add RESEND_API_KEY in Vercel to send order emails.",
    },
    {
      label: "WhatsApp confirmation",
      ok: wa,
      text: wa
        ? `On: every Cash on Delivery order gets a WhatsApp with Confirm / Cancel buttons, one reminder at 8 am if it's still unanswered after 12 hours, and the tracking number when shipped.${lastOut ? ` Last sent ${when(lastOut.createdAt)}.` : ""}${lastIn ? ` Last reply ${when(lastIn.createdAt)}.` : ""}`
        : "Off until the WhatsApp Business keys are added (see docs/WHATSAPP_SETUP.md). Meanwhile customers confirm from the link in their email, and each waiting order has a one-tap WhatsApp button for you.",
    },
    {
      label: "WhatsApp replies",
      ok: wa && Boolean(process.env.WHATSAPP_APP_SECRET && process.env.WHATSAPP_VERIFY_TOKEN),
      text:
        wa && process.env.WHATSAPP_APP_SECRET && process.env.WHATSAPP_VERIFY_TOKEN
          ? `Button taps arrive at ${site.url}/api/webhooks/whatsapp and update the order straight away.`
          : "Needs WHATSAPP_APP_SECRET and WHATSAPP_VERIFY_TOKEN, and the webhook address set in Meta.",
    },
  ];

  return (
    <section className="mt-10 max-w-2xl rounded-lg border border-parchment bg-surface p-5">
      <h2 className="font-serif text-xl">Order messages</h2>
      <ul className="mt-4 space-y-3 text-sm">
        {rows.map((r) => (
          <li key={r.label} className="flex gap-3">
            <span aria-hidden className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${r.ok ? "bg-emerald-500" : "bg-amber-400"}`} />
            <span>
              <span className="font-medium">{r.label}</span>
              <span className="block text-ink-soft">{r.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-ink-soft">
        Add tracking numbers for many orders at once on{" "}
        <Link href="/admin/orders/ship" className="text-gold-dark underline">
          Orders → Add tracking numbers
        </Link>
        .
      </p>
    </section>
  );
}
