"use client";

import { useEffect } from "react";

const MARKS_KEY = "rc-photo-marks";
const LONG_PRESS_MS = 550;

/**
 * Storefront photo protection (mounted once in Storefront, never in admin).
 *
 * Blocks: right-click / long-press "Save image" on photos (`img` or anything
 * inside `[data-photo]`), dragging photos out, Ctrl/⌘+S ("Save page").
 * `.protect-media` on <html> also turns off the iPhone long-press image menu.
 *
 * Photo marks: product photos carry hidden "RUBY CHOICE" marks (PhotoMark).
 * They switch on — and stay on for the rest of the visit (sessionStorage) —
 * as soon as someone tries to save a photo (right-click, long-press, drag,
 * Ctrl+S, print/Save as PDF) or presses a computer screenshot shortcut
 * (Win+Shift+S, ⌘+Shift+3/4/5 — caught as Meta+Shift before the last key,
 * Print Screen). Phone screenshot buttons send no event to a website, which
 * is why the marks stay on after any earlier attempt (e.g. a long-press).
 */
export default function ContentGuard() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("protect-media");

    const marksOn = () => {
      html.classList.add("photo-marks-on");
      try {
        sessionStorage.setItem(MARKS_KEY, "1");
      } catch {}
    };
    try {
      if (sessionStorage.getItem(MARKS_KEY)) html.classList.add("photo-marks-on");
    } catch {}

    const onPhoto = (t: EventTarget | null) =>
      t instanceof Element && (t.tagName === "IMG" || t.closest("[data-photo]") !== null);

    const onContextMenu = (e: Event) => {
      if (!onPhoto(e.target)) return;
      e.preventDefault();
      marksOn();
    };
    const onDragStart = (e: Event) => {
      if (!onPhoto(e.target)) return;
      e.preventDefault();
      marksOn();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && k.toLowerCase() === "s") {
        e.preventDefault();
        marksOn();
      } else if ((k === "Shift" && e.metaKey) || (k === "Meta" && e.shiftKey) || k === "PrintScreen") {
        // Screenshot shortcuts: Win+Shift+S, ⌘+Shift+3/4/5 (the last key never
        // reaches the page, so react to Meta+Shift), Print Screen.
        marksOn();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") marksOn();
    };

    // iPhone Safari fires no contextmenu on a long-press, so time it here: a
    // finger held still (small jitter allowed) on a photo. Not inside the zoom
    // viewer, where holding a finger down to drag is normal.
    let pressTimer: number | undefined;
    let pressAt = { x: 0, y: 0 };
    const cancelPress = () => window.clearTimeout(pressTimer);
    const onTouchStart = (e: TouchEvent) => {
      cancelPress();
      const t = e.target;
      if (e.touches.length !== 1 || !onPhoto(t) || (t instanceof Element && t.closest("[data-photo-zoom]"))) return;
      pressAt = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      pressTimer = window.setTimeout(marksOn, LONG_PRESS_MS);
    };
    const onTouchMove = (e: TouchEvent) => {
      const p = e.touches[0];
      if (e.touches.length !== 1 || !p || Math.hypot(p.clientX - pressAt.x, p.clientY - pressAt.y) > 10) cancelPress();
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("touchend", cancelPress);
    document.addEventListener("touchcancel", cancelPress);
    window.addEventListener("beforeprint", marksOn);
    return () => {
      cancelPress();
      html.classList.remove("protect-media");
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("touchend", cancelPress);
      document.removeEventListener("touchcancel", cancelPress);
      window.removeEventListener("beforeprint", marksOn);
    };
  }, []);

  return null;
}
