import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { STAFF_AREAS, areasOf, requireArea } from "@/lib/staff";
import { PageHeader } from "@/components/admin/ui";
import StaffManager from "@/components/admin/StaffManager";

export const metadata = { title: "Staff" };

export default async function AdminStaffPage() {
  await requireArea("owner");
  const staff = await db.user.findMany({
    where: { role: "STAFF" },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, permissions: true, createdAt: true },
  });

  return (
    <div>
      <PageHeader
        title="Staff"
        subtitle="Give helpers their own login and choose exactly which parts of the admin they can open. Remove access any time; it ends immediately."
      />
      <StaffManager
        areas={STAFF_AREAS}
        members={staff.map((s) => ({
          id: s.id,
          name: s.name,
          email: s.email,
          areas: areasOf(s.permissions),
          since: formatDate(s.createdAt),
        }))}
      />
    </div>
  );
}
