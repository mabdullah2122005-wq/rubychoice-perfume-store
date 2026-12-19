"use client";

import { usePathname } from "next/navigation";
import { useCart } from "./CartProvider";

/**
 * What the bag's stock/price check changed ("… has sold out, so we took it
 * out of your bag"). Shown in the bag panel and on the bag page; anywhere
 * else `floating` shows it at the bottom of the screen.
 */
export default function CartNotices({ floating = false }: { floating?: boolean }) {
  const { notices, dismissNotices, isOpen } = useCart();
  const pathname = usePathname();
  if (notices.length === 0) return null;
  if (floating && (isOpen || pathname === "/cart" || pathname.startsWith("/checkout"))) return null;

  const box = (
    <div role="status" className="flex items-start gap-3 border border-gold/30 bg-surface px-3.5 py-3 text-[13px] leading-snug text-ink">
      <ul className="flex-1 space-y-1">
        {notices.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
      <button type="button" onClick={dismissNotices} aria-label="Close message" className="-m-1 shrink-0 p-1 text-ink-soft transition hover:text-ink">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
  if (!floating) return box;
  return <div className="fixed inset-x-3 bottom-3 z-[55] mx-auto max-w-md shadow-xl shadow-ink/15">{box}</div>;
}
