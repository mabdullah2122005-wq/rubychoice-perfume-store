"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type Event = {
  id: string;
  area: string;
  kind: string;
  title: string;
  body: string;
  href: string;
  actor: string;
  createdAt: string;
};

const AREA_DOT: Record<string, string> = {
  orders: "bg-emerald-600",
  products: "bg-amber-500",
  finance: "bg-[#7a1f33]",
  discounts: "bg-sky-600",
  marketing: "bg-violet-600",
  reviews: "bg-yellow-500",
  inbox: "bg-teal-600",
  customers: "bg-indigo-500",
  general: "bg-ink-soft",
};

function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d} day${d === 1 ? "" : "s"} ago`;
  return new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", timeZone: "Asia/Karachi" }).format(new Date(iso));
}

/** Admin top-bar bell: what's happening in the business, checked every minute. */
export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [unread, setUnread] = useState(0);
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setEvents(data.events ?? []);
      setUnread(data.unread ?? 0);
      setSeenAt(data.seenAt ?? null);
      setLoaded(true);
    } catch {
      /* offline: try again next minute */
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 60_000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      setUnread(0);
      fetch("/api/admin/notifications", { method: "POST" }).catch(() => {});
    }
  }

  const isNew = (e: Event) => Boolean(seenAt && e.createdAt > seenAt);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        aria-expanded={open}
        className="relative rounded-full p-2 text-ink hover:bg-cream-dark"
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-gold px-1 text-center text-[10px] font-medium leading-[18px] text-cream">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-xl border border-parchment bg-surface shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-[23rem]">
          <div className="flex items-center justify-between border-b border-parchment px-4 py-3">
            <p className="text-[13px] font-medium">What&apos;s happening</p>
            <Link href="/admin/activity" onClick={() => setOpen(false)} className="text-xs text-gold hover:underline">
              See everything →
            </Link>
          </div>
          <ul className="max-h-[min(70vh,28rem)] divide-y divide-parchment/70 overflow-y-auto">
            {!loaded && <li className="px-4 py-8 text-center text-sm text-ink-soft">Loading…</li>}
            {loaded && events.length === 0 && (
              <li className="px-4 py-8 text-center text-sm text-ink-soft">Nothing yet. New orders, expenses and changes will show up here.</li>
            )}
            {events.map((e) => {
              const inner = (
                <div className={`flex gap-3 px-4 py-3 ${isNew(e) ? "bg-gold/[0.05]" : ""}`}>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${AREA_DOT[e.area] ?? "bg-ink-soft"}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className={`text-[13px] leading-snug ${isNew(e) ? "font-medium" : ""}`}>{e.title}</p>
                    {e.body && <p className="mt-0.5 line-clamp-2 whitespace-pre-line text-xs text-ink-soft">{e.body}</p>}
                    <p className="mt-1 text-[11px] text-ink-soft/80">
                      {timeAgo(e.createdAt)}
                      {e.actor && ` · ${e.actor}`}
                    </p>
                  </div>
                </div>
              );
              return (
                <li key={e.id}>
                  {e.href ? (
                    <Link href={e.href} onClick={() => setOpen(false)} className="block hover:bg-cream-dark/60">
                      {inner}
                    </Link>
                  ) : (
                    inner
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
