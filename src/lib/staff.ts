// Back-office access: the owner (role ADMIN) sees everything; staff (role
// STAFF) see only the areas the owner ticked for them. Always checked
// server-side against the database: pages call requireArea(), API routes
// call staffFor().
import { cache } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, type SessionUser } from "./auth";
import { STAFF_AREA_KEYS } from "./validation";

export type Area = (typeof STAFF_AREA_KEYS)[number];

export const STAFF_AREAS: { key: Area; label: string; note: string }[] = [
  { key: "orders", label: "Orders", note: "Orders, invoices, abandoned checkouts" },
  { key: "products", label: "Products & inventory", note: "Add/edit products, stock" },
  { key: "customers", label: "Customers", note: "Customer list and profiles, exports" },
  { key: "analytics", label: "Analytics", note: "Sales reports and numbers on Home" },
  { key: "marketing", label: "Marketing", note: "Email campaigns, ad audiences, pixels" },
  { key: "discounts", label: "Discounts", note: "Discount codes and automatic discounts" },
  { key: "reviews", label: "Reviews", note: "Moderate reviews" },
  { key: "inbox", label: "Inbox", note: "Contact-form messages" },
  { key: "finance", label: "Finance & partners", note: "Expenses, profit, partner shares, reports, documents" },
];

export type BackOfficeUser = SessionUser & { isOwner: boolean; areas: Area[] };

export function areasOf(permissions: unknown): Area[] {
  if (!Array.isArray(permissions)) return [];
  return permissions.filter((p): p is Area => (STAFF_AREA_KEYS as readonly string[]).includes(p));
}

/** The signed-in owner or staff member, or null for everyone else. */
export const getBackOfficeUser = cache(async (): Promise<BackOfficeUser | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  if (user.role === "ADMIN") return { ...user, isOwner: true, areas: [...STAFF_AREA_KEYS] };
  if (user.role === "STAFF") {
    const areas = areasOf(user.permissions);
    return areas.length ? { ...user, isOwner: false, areas } : null;
  }
  return null;
});

export const can = (user: BackOfficeUser | null, area: Area | "owner") =>
  Boolean(user && (area === "owner" ? user.isOwner : user.areas.includes(area)));

/** For back-office pages: sends people without access back to admin Home. */
export async function requireArea(area: Area | "owner"): Promise<BackOfficeUser> {
  const user = await getBackOfficeUser();
  if (!user) redirect("/login?next=/admin");
  if (!can(user, area)) redirect("/admin?denied=1");
  return user;
}

/** For back-office API routes: the user if they may use `area`, else null (→ 403). */
export async function staffFor(area: Area | "owner"): Promise<BackOfficeUser | null> {
  const user = await getBackOfficeUser();
  return can(user, area) ? user : null;
}
