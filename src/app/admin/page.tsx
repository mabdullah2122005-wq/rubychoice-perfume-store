import { redirect } from "next/navigation";
import { getDashboardData, type HomeAccess } from "@/lib/admin-dashboard";
import AdminDashboardView from "@/components/admin/AdminDashboardView";
import { can, getBackOfficeUser } from "@/lib/staff";
import { STAFF_AREA_KEYS } from "@/lib/validation";
import { param, type SearchParams } from "@/lib/admin-data";

export const metadata = { title: { absolute: "Home · Admin" } };

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await getBackOfficeUser();
  if (!user) redirect("/login?next=/admin");
  const access = Object.fromEntries(
    [...STAFF_AREA_KEYS, "owner" as const].map((a) => [a, can(user, a)])
  ) as HomeAccess;
  const [data, params] = await Promise.all([getDashboardData(access), searchParams]);
  return <AdminDashboardView data={data} can={access} denied={param(params, "denied") === "1"} allWishlist={param(params, "wishlist") === "all"} />;
}
