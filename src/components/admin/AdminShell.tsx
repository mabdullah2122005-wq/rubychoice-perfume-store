"use client";

import Link from "@/components/admin/AdminLink";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import LiveRefresh from "./LiveRefresh";
import NotificationBell from "./NotificationBell";

type Badges = { orders: number; messages: number; lowStock: number };

const ICONS: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  orders: "M6 2h12l2 4v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6zM4 6h16M9 10a3 3 0 0 0 6 0",
  products: "M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01",
  inventory: "M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8",
  customers: "M16 20v-1.5A3.5 3.5 0 0 0 12.5 15h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM20 20v-1.5a3.5 3.5 0 0 0-2.5-3.4M15.5 3.2a4 4 0 0 1 0 7.6",
  analytics: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  marketing: "M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14",
  discounts: "M9 15 15 9M9.5 9.5h.01M14.5 14.5h.01M12 2l2.4 2.4H18a1.6 1.6 0 0 1 1.6 1.6v3.6L22 12l-2.4 2.4V18a1.6 1.6 0 0 1-1.6 1.6h-3.6L12 22l-2.4-2.4H6A1.6 1.6 0 0 1 4.4 18v-3.6L2 12l2.4-2.4V6A1.6 1.6 0 0 1 6 4.4h3.6z",
  reviews: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  inbox: "M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z",
  cart: "M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2M9.5 20.5h.01M17 20.5h.01",
  activity: "M22 12h-4l-3 9L9 3l-3 9H2",
  finance: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M16 14.5h2",
  receipt: "M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4",
  partners: "M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM16 11a3.5 3.5 0 1 0 0-7M2 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1M16 14h1a5 5 0 0 1 5 5v1",
  report: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 17v-3M12 17v-6M16 17v-4",
  folder: "M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  sliders: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4",
  staff: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1M17.5 4.5l1 1 2-2",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 14H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 10h.1a2 2 0 1 1 0 4z",
};

type NavItem = {
  href: string;
  label: string;
  icon: string;
  /** Back-office area needed to see it ("owner" = owner only, none = everyone). */
  area?: string;
  badge?: keyof Badges;
  exact?: boolean;
  sub?: boolean;
};

const SECTIONS: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/admin", label: "Home", icon: "home", exact: true },
      { href: "/admin/activity", label: "Activity", icon: "activity" },
      { href: "/admin/orders", label: "Orders", icon: "orders", area: "orders", badge: "orders" },
      { href: "/admin/checkouts", label: "Abandoned checkouts", icon: "cart", area: "orders", sub: true },
      { href: "/admin/products", label: "Products", icon: "products", area: "products" },
      { href: "/admin/inventory", label: "Inventory", icon: "inventory", area: "products", badge: "lowStock" },
      { href: "/admin/customers", label: "Customers", icon: "customers", area: "customers" },
      { href: "/admin/analytics", label: "Analytics", icon: "analytics", area: "analytics" },
    ],
  },
  {
    title: "Grow",
    items: [
      { href: "/admin/marketing", label: "Marketing", icon: "marketing", area: "marketing" },
      { href: "/admin/coupons", label: "Discounts", icon: "discounts", area: "discounts" },
      { href: "/admin/reviews", label: "Reviews", icon: "reviews", area: "reviews" },
      { href: "/admin/messages", label: "Inbox", icon: "inbox", area: "inbox", badge: "messages" },
    ],
  },
  {
    title: "Money & partners",
    items: [
      { href: "/admin/finance", label: "Finance overview", icon: "finance", area: "finance", exact: true },
      { href: "/admin/finance/expenses", label: "Expenses & income", icon: "receipt", area: "finance" },
      { href: "/admin/finance/partners", label: "Partners", icon: "partners", area: "finance" },
      { href: "/admin/finance/reports", label: "Reports", icon: "report", area: "finance" },
      { href: "/admin/finance/documents", label: "Documents", icon: "folder", area: "finance" },
      { href: "/admin/finance/settings", label: "Finance settings", icon: "sliders", area: "owner", sub: true },
    ],
  },
  {
    items: [
      { href: "/admin/staff", label: "Staff", icon: "staff", area: "owner" },
      { href: "/admin/settings", label: "Settings", icon: "settings", area: "owner" },
    ],
  },
];

function Icon({ name }: { name: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

export default function AdminShell({
  email,
  isOwner,
  areas,
  storeLive,
  storeMode,
  pulse,
  badges,
  children,
}: {
  email: string;
  isOwner: boolean;
  areas: string[];
  storeLive: boolean;
  storeMode: string;
  /** Changes whenever anything in the store changes (lib/pulse.ts). */
  pulse: string;
  badges: Badges;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const allowed = (item: NavItem) => !item.area || (item.area === "owner" ? isOwner : areas.includes(item.area));
  const sections = SECTIONS.map((s) => ({ ...s, items: s.items.filter(allowed) })).filter((s) => s.items.length > 0);

  // Close the phone menu after navigating.
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-5 px-3 py-4">
      {sections.map((section, s) => (
        <div key={s}>
          {section.title && (
            <p className="px-3 pb-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-ink-soft/80">{section.title}</p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const active = isActive(item.href, item.exact);
              const count = item.badge ? badges[item.badge] : 0;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-md py-2 pr-3 transition ${item.sub ? "pl-6 text-[12.5px]" : "pl-3 text-[13.5px]"} ${
                      active ? "bg-ink text-cream" : "text-ink hover:bg-cream-dark"
                    }`}
                  >
                    <Icon name={item.icon} />
                    <span className="flex-1">{item.label}</span>
                    {count > 0 && (
                      <span
                        className={`min-w-5 rounded-full px-1.5 text-center text-[10.5px] font-medium leading-5 ${
                          active ? "bg-cream text-ink" : item.badge === "lowStock" ? "bg-amber-100 text-amber-900" : "bg-gold text-cream"
                        }`}
                      >
                        {count > 99 ? "99+" : count}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#f6f3ee] print:bg-white">
      {/* Top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-parchment bg-surface px-3 sm:px-5 print:hidden">
        <button
          type="button"
          className="rounded-md p-2 text-ink hover:bg-cream-dark lg:hidden"
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M3 7h18M3 12h18M3 17h18" />}
          </svg>
        </button>
        <Link href="/admin" className="flex items-baseline gap-2 whitespace-nowrap">
          <span className="font-logo text-lg tracking-[0.12em] sm:tracking-[0.16em]">RUBY CHOICE</span>
          <span className="hidden text-[10px] uppercase tracking-[0.24em] text-ink-soft sm:inline">Admin</span>
        </Link>
        <Link
          href={isOwner ? "/admin/settings" : "/admin"}
          className={`ml-2 hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${
            storeLive ? "bg-emerald-100 text-emerald-900" : "bg-wine/10 text-wine"
          }`}
          title="Store mode (change in Settings)"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${storeLive ? "bg-emerald-600" : "bg-wine"}`} />
          {storeLive ? "Store live" : storeMode === "MAINTENANCE" ? "Maintenance" : "Coming soon"}
        </Link>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <LiveRefresh pulse={pulse} />
          <span className="hidden text-xs text-ink-soft md:inline">{email}</span>
          <NotificationBell />
          {/* Plain link (not prefetched): /api/preview turns on the owner/staff
              view of a closed store, then opens the homepage. */}
          <a href="/api/preview?to=/" className="btn-outline whitespace-nowrap !px-2.5 !py-1.5 !text-[10px] sm:!px-3" target="_blank" rel="noopener noreferrer" aria-label="View store (opens in a new tab)">
            <span className="hidden sm:inline">View store</span>
            <span className="sm:hidden">Store</span> ↗
          </a>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar (desktop) */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r border-parchment bg-surface lg:block print:hidden">
          {nav}
        </aside>

        {/* Sidebar (phone drawer) */}
        {open && (
          <div className="fixed inset-0 top-14 z-30 lg:hidden print:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/30" onClick={() => setOpen(false)} />
            <aside className="relative h-full w-64 overflow-y-auto border-r border-parchment bg-surface shadow-xl">{nav}</aside>
          </div>
        )}

        <div className="min-w-0 flex-1 px-3 py-6 sm:px-6 lg:px-8 lg:py-8 print:p-0">
          <div className="mx-auto max-w-6xl">{children}</div>
        </div>
      </div>
    </div>
  );
}
