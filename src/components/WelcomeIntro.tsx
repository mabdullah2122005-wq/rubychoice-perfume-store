"use client";

import { useCallback, useEffect, useState } from "react";
import { site } from "@/lib/site";

// localStorage key + 7-day TTL. A returning customer on the same browser
// skips the welcome overlay entirely; new visitors (or cleared-storage
// visitors) see the brief intro once.
const SEEN_KEY = "rc_seen";
const SEEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function alreadyWelcomed(): boolean {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    // Treat a malformed value as "not seen" so we don't get stuck in a loop.
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts < SEEN_TTL_MS;
  } catch {
    return false;
  }
}

function markWelcomed(): void {
  try {
    localStorage.setItem(SEEN_KEY, String(Date.now()));
  } catch {
    // localStorage disabled / full — fine, we'll just show again next time.
  }
}

/**
 * Brief branded welcome — shown once per browser (TTL'd in localStorage) so
 * every later page loads instantly. Server-rendered so it covers the page
 * from the first paint; a pre-paint script in the layout hides it on
 * repeat visits, no flash.
 */
export default function WelcomeIntro() {
  const [show, setShow] = useState(true);

  const dismiss = useCallback(() => {
    markWelcomed();
    setShow(false);
    document.documentElement.style.overflow = "";
  }, []);

  useEffect(() => {
    if (alreadyWelcomed()) {
      // Already welcomed recently. Update timestamp to extend the TTL
      // so it doesn't expire while the user is actively browsing.
      markWelcomed();
      setShow(false);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.style.overflow = "hidden";
    const timer = setTimeout(dismiss, reduce ? 400 : 2000);
    return () => {
      clearTimeout(timer);
      document.documentElement.style.overflow = "";
    };
  }, [dismiss]);

  if (!show) return null;

  return (
    <div className="welcome-overlay" role="presentation" onClick={dismiss}>
      <div className="welcome-inner">
        <p className="welcome-brand font-serif">{site.name.toUpperCase()}</p>
        <span className="welcome-rule" aria-hidden />
        <p className="welcome-tag">Maison de parfum · Pakistan</p>
        <button
          type="button"
          onClick={dismiss}
          className="mt-8 rounded-full border border-ink/30 px-6 py-2 text-[10px] uppercase tracking-[0.28em] text-ink-soft transition hover:border-ink hover:text-ink"
        >
          Enter the maison
        </button>
      </div>
    </div>
  );
}
