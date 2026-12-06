import { redirect } from "next/navigation";
import { getAdminUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getStoreSettings, storefrontClosed } from "@/lib/settings";
import { NEEDS_ACTION } from "@/lib/admin-utils";
import AdminShell from "@/components/admin/AdminShell";

export const metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Role check against the database on every admin render — the proxy only
  // verifies that a session exists.
  const admin = await getAdminUser();
  if (!admin) redirect("/login?next=/admin");

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [settings, needsAction, newMessages, lowStock] = await Promise.all([
    getStoreSettings(),
    db.order.count({ where: { status: { in: NEEDS_ACTION } } }),
    db.contactMessage.count({ where: { createdAt: { gte: weekAgo } } }),
    db.product.count({ where: { published: true, stock: { lte: 5 } } }),
  ]);

  return (
    <AdminShell
      email={admin.email}
      storeLive={!storefrontClosed(settings)}
      storeMode={settings.mode}
      badges={{ orders: needsAction, messages: newMessages, lowStock }}
    >
      {children}
    </AdminShell>
  );
}
