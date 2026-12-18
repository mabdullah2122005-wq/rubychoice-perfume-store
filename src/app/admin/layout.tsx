import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getStoreSettings, storefrontClosed } from "@/lib/settings";
import { NEEDS_ACTION } from "@/lib/admin-utils";
import { getBackOfficeUser, can } from "@/lib/staff";
import { adminPulse } from "@/lib/pulse";
import AdminShell from "@/components/admin/AdminShell";

export const metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Role check against the database on every admin render — the proxy only
  // verifies that a session exists. Owner = everything; staff = their areas.
  const user = await getBackOfficeUser();
  if (!user) redirect("/login?next=/admin");

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const zero = Promise.resolve(0);
  const [pulse, settings, needsAction, newMessages, lowStock] = await Promise.all([
    adminPulse(),
    getStoreSettings(),
    can(user, "orders") ? db.order.count({ where: { status: { in: NEEDS_ACTION } } }) : zero,
    can(user, "inbox") ? db.contactMessage.count({ where: { createdAt: { gte: weekAgo } } }) : zero,
    can(user, "products") ? db.product.count({ where: { published: true, stock: { lte: 5 } } }) : zero,
  ]);

  return (
    <main className="flex-1">
      <AdminShell
        email={user.email}
        isOwner={user.isOwner}
        areas={user.areas}
        storeLive={!storefrontClosed(settings)}
        storeMode={settings.mode}
        pulse={pulse}
        badges={{ orders: needsAction, messages: newMessages, lowStock }}
      >
        {children}
      </AdminShell>
    </main>
  );
}
