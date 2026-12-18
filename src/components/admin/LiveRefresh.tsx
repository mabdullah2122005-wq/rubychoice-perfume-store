"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

/** Sent on window when something in the store changed (the bell listens too). */
export const STORE_CHANGED = "admin:store-changed";

const CHECK_EVERY = 4_000;
/** Nobody has touched this screen for a while: check less often. */
const IDLE_AFTER = 10 * 60_000;
const IDLE_CHECK_EVERY = 15_000;
/** Shortest time between two refreshes, however busy the shop is. */
const MIN_GAP = 5_000;
/** Refresh now and then anyway, so "5 min ago" and today's numbers stay right. */
const REFRESH_ANYWAY = 2 * 60_000;

const TEXT_TYPES = new Set(["text", "email", "tel", "url", "number", "password", "date", "month", "datetime-local"]);

type TextField = HTMLInputElement | HTMLTextAreaElement;
type Status = "live" | "waiting" | "offline" | "signedout";

/** A box whose text gets saved (search boxes don't count). */
function textField(target: EventTarget | null): TextField | null {
  if (target instanceof HTMLTextAreaElement) return target;
  if (target instanceof HTMLInputElement && TEXT_TYPES.has(target.type)) return target.form?.hasAttribute("action") ? null : target;
  return null;
}

/**
 * Keeps the open admin page up to date by itself: asks /api/admin/pulse
 * whether anything changed and, if so, reloads the page's data in place
 * (scroll position, open panels and typed text stay).
 *
 * It waits while someone is clicking or typing, and while a box holds unsaved
 * text: Next turns a refresh into a full page load when a new version of the
 * site is out or the server fails, and that would lose the text. A form marked
 * data-live-hold (the product form) is left alone from the first touch until
 * the page is left, because it also holds unsaved colours, sizes and photos.
 */
export default function LiveRefresh({ pulse }: { pulse: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("live");
  const [refreshing, startRefresh] = useTransition();
  const [, nudge] = useState(0);
  const seen = useRef(pulse);
  const busy = useRef(false);

  // The layout reads the code again with every refresh.
  useEffect(() => {
    seen.current = pulse;
  }, [pulse]);

  useEffect(() => {
    busy.current = refreshing;
  }, [refreshing]);

  useEffect(() => {
    let nextCheck = Date.now() + CHECK_EVERY;
    let checking = false;
    let fails = 0;
    let changed = false; // something new is waiting to be shown
    let lastOk = Date.now();
    let lastRefresh = Date.now();

    // What the person is doing.
    let pressed = false;
    let lastKey = 0;
    let lastPress = 0;
    let lastMove = 0;
    let lastTouch = Date.now();
    // Unsaved work, for the page at `url` only.
    let url = location.href;
    let held = false;
    const before = new Map<TextField, string>();
    const typed = new Set<TextField>();

    function forgetOldPage() {
      if (url === location.href) return;
      url = location.href;
      held = false;
      before.clear();
      typed.clear();
    }

    function unsavedWork(): boolean {
      forgetOldPage();
      if (held) return true;
      for (const el of typed) {
        if (!el.isConnected) typed.delete(el);
        else if (el.value !== (before.get(el) ?? "")) return true;
      }
      return false;
    }

    function handsOff(now: number): boolean {
      if (pressed || now - lastKey < 2_500 || now - lastPress < 1_500) return false;
      // Don't move a list under a moving mouse (but don't wait forever either).
      if (now - lastMove < 700 && now - lastRefresh < 30_000) return false;
      // A dropdown may still be open.
      if (document.activeElement instanceof HTMLSelectElement && now - lastPress < 10_000) return false;
      return true;
    }

    async function check() {
      checking = true;
      try {
        const res = await fetch("/api/admin/pulse", { cache: "no-store", signal: AbortSignal.timeout(10_000) });
        if (res.status === 401) {
          setStatus("signedout");
          return;
        }
        if (!res.ok) throw new Error();
        const data: { pulse: string } = await res.json();
        fails = 0;
        lastOk = Date.now();
        if (data.pulse !== seen.current) {
          seen.current = data.pulse;
          changed = true;
          window.dispatchEvent(new Event(STORE_CHANGED));
        }
        setStatus(changed && unsavedWork() ? "waiting" : "live");
      } catch {
        // One miss is normal on a phone; say so after the second.
        if (++fails >= 2) setStatus("offline");
      } finally {
        checking = false;
        nextCheck = Date.now() + (Date.now() - lastTouch > IDLE_AFTER ? IDLE_CHECK_EVERY : CHECK_EVERY);
      }
    }

    function beat() {
      if (document.visibilityState !== "visible") return;
      // React (19.2, Next 16.2) sometimes misses that a refresh's new data has
      // arrived and keeps the old page until anything else on it updates. This
      // empty update is that "anything else", also for router.refresh() calls
      // of the buttons and forms.
      nudge((n) => n + 1);
      if (busy.current) return;
      const now = Date.now();
      if (!checking && now >= nextCheck) void check();
      // Only right after a good answer: a refresh that can't reach the server
      // would leave the page.
      if (now - lastOk > IDLE_CHECK_EVERY + 2_000 || fails > 0) return;
      if (!(changed && now - lastRefresh >= MIN_GAP) && now - lastRefresh < REFRESH_ANYWAY) return;
      if (!handsOff(now) || unsavedWork()) return;
      changed = false;
      lastRefresh = now;
      setStatus("live");
      startRefresh(() => router.refresh());
    }

    const wake = () => {
      if (document.visibilityState !== "visible") return;
      lastTouch = Date.now();
      nextCheck = 0;
      beat();
    };
    const hold = (target: EventTarget | null) => {
      if (!(target instanceof Element) || !target.closest("[data-live-hold]")) return;
      forgetOldPage();
      held = true;
    };
    const onKey = (e: Event) => {
      lastKey = lastTouch = Date.now();
      hold(e.target);
    };
    const onPress = (e: Event) => {
      pressed = true;
      lastPress = lastTouch = Date.now();
      hold(e.target);
    };
    const onRelease = () => {
      pressed = false;
      lastPress = Date.now();
    };
    // Dropping photos on the product form counts as touching it.
    const onDrop = (e: Event) => {
      onRelease();
      hold(e.target);
    };
    const onMove = (e: Event) => {
      lastMove = lastTouch = Date.now();
      // The button was let go outside the window.
      if (e instanceof PointerEvent && e.buttons === 0) pressed = false;
    };
    const onFocusIn = (e: Event) => {
      forgetOldPage();
      const el = textField(e.target);
      if (el && !before.has(el)) before.set(el, el.value);
    };
    const onInput = (e: Event) => {
      onKey(e);
      forgetOldPage();
      const el = textField(e.target);
      if (el) typed.add(el);
    };
    // Saved (or refused, with the form still open and its text still in it).
    const onSubmit = () => {
      setTimeout(() => {
        typed.clear();
        before.clear();
      }, 4_000);
    };

    const listeners: [string, (e: Event) => void][] = [
      ["keydown", onKey],
      ["pointerdown", onPress],
      ["pointerup", onRelease],
      ["pointercancel", onRelease],
      ["dragend", onRelease],
      ["drop", onDrop],
      ["pointermove", onMove],
      ["scroll", onMove],
      ["focusin", onFocusIn],
      ["input", onInput],
      ["submit", onSubmit],
    ];
    for (const [name, fn] of listeners) document.addEventListener(name, fn, { capture: true, passive: true });
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("online", wake);
    const timer = setInterval(beat, 1_000);
    return () => {
      clearInterval(timer);
      for (const [name, fn] of listeners) document.removeEventListener(name, fn, { capture: true });
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
      window.removeEventListener("online", wake);
    };
  }, [router]);

  if (status === "signedout") {
    return (
      <a href="/login?next=/admin" className="whitespace-nowrap text-xs text-wine underline">
        Signed out<span className="hidden sm:inline">. Sign in again</span>
      </a>
    );
  }
  const look = {
    live: { dot: "bg-emerald-600", text: "Updates by itself", title: "This page updates by itself when anything changes." },
    waiting: { dot: "bg-amber-500", text: "Updates paused", title: "Something changed. It will show when you save, clear or leave what you are typing." },
    offline: { dot: "bg-wine", text: "No connection", title: "Can't reach the store right now. Trying again every few seconds." },
  }[status];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] text-ink-soft" title={look.title}>
      <span className={`h-1.5 w-1.5 rounded-full ${look.dot}`} aria-hidden="true" />
      <span className={status === "live" ? "sr-only xl:not-sr-only" : "sr-only sm:not-sr-only"}>{look.text}</span>
    </span>
  );
}
