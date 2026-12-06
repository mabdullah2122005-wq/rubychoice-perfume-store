"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import NewsletterForm, { NEWSLETTER_JOINED_KEY } from "./NewsletterForm";

// First-visit welcome offer: after a shopper has browsed for a little while,
// a card invites them to join the list for 10% off (the same WELCOME10 offer
// as the footer form). Never on checkout/cart/account pages, never again
// once joined, and a "no thanks" keeps it away for two weeks.

const DISMISSED_KEY = "rc-welcome-dismissed";
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;
const DELAY_MS = 20_000;
const QUIET_PATHS = ["/checkout", "/cart", "/account", "/login", "/register", "/reset-password", "/track", "/order", "/admin"];

function eligiblePath(path: string): boolean {
  return !QUIET_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
}

function alreadyHandled(): boolean {
  try {
    if (localStorage.getItem(NEWSLETTER_JOINED_KEY)) return true;
    const dismissed = Number(localStorage.getItem(DISMISSED_KEY));
    return Number.isFinite(dismissed) && Date.now() - dismissed < SNOOZE_MS;
  } catch {
    return true; // storage blocked: don't risk showing it on every page
  }
}

export default function WelcomeOffer() {
  const pathname = usePathname();
  const [due, setDue] = useState(false);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    } catch {
      // ignore
    }
    setOpen(false);
    setDue(false);
  }, []);

  // One timer per visit; the card waits for a suitable page if needed.
  useEffect(() => {
    if (alreadyHandled()) return;
    const t = setTimeout(() => setDue(true), DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!due || open || !eligiblePath(pathname) || alreadyHandled()) return;
    const t = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(t);
  }, [due, open, pathname]);

  // Hidden (not dismissed) while the shopper is on checkout, cart etc.
  const visible = open && eligiblePath(pathname);

  useEffect(() => {
    if (!visible) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [visible, dismiss]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-3 sm:items-center sm:p-6">
      <div className="animate-fade-in absolute inset-0 bg-ink/45" onClick={dismiss} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        className="animate-fade-up relative grid w-full max-w-[760px] overflow-hidden bg-cream shadow-2xl sm:grid-cols-[0.9fr_1.1fr]"
      >
        <div className="relative hidden min-h-[420px] sm:block">
          {/* Mounted only when the card opens, so load it straight away. */}
          <Image src="/editorial/lace-blush.jpg" alt="" fill sizes="340px" loading="eager" className="object-cover" />
        </div>
        <div className="relative px-6 pb-7 pt-9 sm:px-10 sm:py-12">
          <button
            ref={closeRef}
            type="button"
            onClick={dismiss}
            aria-label="Close"
            className="absolute right-3 top-3 p-2 text-ink-soft transition hover:text-ink"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          <p className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.28em] text-gold">
            <span className="h-px w-8 bg-gold/60" aria-hidden="true" />
            Welcome to Ruby Choice
          </p>
          <h2 id="welcome-title" className="mt-4 font-serif text-[2rem] leading-[1.1] sm:text-[2.4rem]">
            Take 10% off your <span className="italic text-gold">first order</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            Join the list for first access to new collections and private offers. Your code
            appears the moment you sign up.
          </p>
          <div className="mt-6">
            <NewsletterForm />
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="mt-5 text-[10.5px] uppercase tracking-[0.2em] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
          >
            No thanks
          </button>
          <p className="mt-4 text-[11px] text-ink-soft/80">Unsubscribe any time. We never share your email.</p>
        </div>
      </div>
    </div>
  );
}
