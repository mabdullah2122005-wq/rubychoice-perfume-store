"use client";

import { useEffect } from "react";

/** How long the marks stay up after a screenshot shortcut (⌘⇧4 needs time to select). */
const SCREENSHOT_MS = 6000;
/** The phone takes its picture within a moment after a three-finger swipe ends. */
const SWIPE_SHOT_MS = 2500;
/** A finger held still this long is a long-press (Android opens its menu at about 500 ms). */
const HOLD_MS = 300;

/** Address of the marked copy of the photo an <img> shows, or null if it isn't one of ours. */
function markedSrc(img: HTMLImageElement): string | null {
  try {
    const shown = new URL(img.currentSrc || img.src, location.href);
    const path = shown.pathname === "/_next/image" ? shown.searchParams.get("url") : shown.pathname;
    return shown.origin === location.origin && path?.startsWith("/") ? `/api/photo${path}` : null;
  } catch {
    return null;
  }
}

/**
 * Storefront photo protection (mounted once in Storefront, never in admin).
 * The photos on the page ALWAYS look clean. "RUBY CHOICE" marks only go on:
 *
 * 1. SAVED photos. On a right-click (or Android long-press) an invisible image
 *    is laid exactly over the photo just before the browser's menu opens. Its
 *    file is the marked copy (api/photo), so "Save image", "Copy image" and
 *    "Open image in new tab" all give that one. If it can't be placed, the menu
 *    is blocked instead: a clean copy is never offered. On iPhones the
 *    long-press image menu is off (`.protect-media`).
 * 2. SCREENSHOTS that a page can notice: Win+Shift+S and ⌘+Shift+3/4/5 (seen as
 *    Meta+Shift, the last key never reaches the page) and the three-finger
 *    screenshot swipe of many Android phones. They show the hidden PhotoMark
 *    tiles for a moment (`photo-marks-on` on <html>). Screenshots taken with a
 *    phone's buttons, or with Print Screen, give a website no warning at all.
 * 3. Printing (the print rule for `.photo-mark` in globals.css).
 *
 * Also blocked: dragging photos out and Ctrl/⌘+S ("Save page").
 */
export default function ContentGuard() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("protect-media");

    const onPhoto = (t: EventTarget | null) =>
      t instanceof Element && (t.tagName === "IMG" || t.closest("[data-photo]") !== null);

    // ——— 1. Saved photos ———
    let cover: HTMLImageElement | null = null;
    let menuOpened = false;
    let menuAt = { x: 0, y: 0 };
    let holdTimer: number | undefined;
    let holdAt = { x: 0, y: 0 };
    let threeFingers = false;

    const uncover = () => {
      cover?.remove();
      cover = null;
      menuOpened = false;
    };
    const coverAt = (x: number, y: number) => {
      uncover();
      const stack = document.elementsFromPoint(x, y);
      if (!onPhoto(stack[0] ?? null)) return;
      const img = stack.find((el): el is HTMLImageElement => el instanceof HTMLImageElement);
      const src = img && markedSrc(img);
      if (!img || !src) return;
      // Our photos fill their box, so cover that box: the nearest positioned parent.
      let box = img.parentElement;
      while (box && getComputedStyle(box).position === "static") box = box.parentElement;
      if (!box || box === document.body) return;
      cover = document.createElement("img");
      cover.src = src;
      cover.alt = "";
      cover.setAttribute("aria-hidden", "true");
      // Over the photo, under the buttons and badges (z-10).
      cover.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;z-index:5";
      box.append(cover);
    };

    const onPointerDown = (e: PointerEvent) => {
      uncover();
      if (e.pointerType !== "touch" && (e.button === 2 || (e.button === 0 && e.ctrlKey))) coverAt(e.clientX, e.clientY);
    };
    // The page gets no moves while the menu is open, so a real move means it has closed.
    const onPointerMove = (e: PointerEvent) => {
      if (menuOpened && Math.hypot(e.clientX - menuAt.x, e.clientY - menuAt.y) > 4) uncover();
    };
    const onContextMenu = (e: MouseEvent) => {
      if (cover && e.target === cover) {
        menuOpened = true;
        menuAt = { x: e.clientX, y: e.clientY };
      } else if (onPhoto(e.target)) e.preventDefault();
    };

    const cancelHold = () => window.clearTimeout(holdTimer);
    const onTouchStart = (e: TouchEvent) => {
      cancelHold();
      // Nobody browses with three fingers: it is the phone's screenshot swipe.
      if (e.touches.length >= 3) {
        threeFingers = true;
        marksOn();
      }
      if (e.touches.length !== 1 || !onPhoto(e.target)) return;
      const { clientX: x, clientY: y } = e.touches[0];
      holdAt = { x, y };
      holdTimer = window.setTimeout(() => coverAt(x, y), HOLD_MS);
    };
    const onTouchMove = (e: TouchEvent) => {
      const p = e.touches[0];
      if (e.touches.length !== 1 || !p || Math.hypot(p.clientX - holdAt.x, p.clientY - holdAt.y) > 10) cancelHold();
    };
    const onTouchEnd = (e: TouchEvent) => {
      cancelHold();
      if (threeFingers && e.touches.length === 0) {
        threeFingers = false;
        marksOn(SWIPE_SHOT_MS);
      }
      if (!menuOpened) uncover();
    };

    const onDragStart = (e: Event) => {
      if (onPhoto(e.target)) e.preventDefault();
    };

    // ——— 2. Screenshots ———
    let marksTimer: number | undefined;
    const marksOff = () => {
      window.clearTimeout(marksTimer);
      html.classList.remove("photo-marks-on");
    };
    const marksOn = (ms = SCREENSHOT_MS) => {
      window.clearTimeout(marksTimer);
      html.classList.add("photo-marks-on");
      marksTimer = window.setTimeout(marksOff, ms);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.metaKey && e.shiftKey) {
        // Any other key means a different shortcut (⌘⇧T, Win+Shift+arrow…).
        if (["meta", "shift", "s", "3", "4", "5", "#", "$", "%"].includes(k)) marksOn();
        else marksOff();
      } else if ((e.ctrlKey || e.metaKey) && !e.altKey && k === "s") {
        e.preventDefault();
      }
    };
    // Back from the Windows snipping screen: the picture is taken.
    const onFocus = () => {
      if (html.classList.contains("photo-marks-on")) marksTimer = window.setTimeout(marksOff, 200);
    };

    // Capture phase: before the page's own handlers (the zoom viewer, sliders).
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointermove", onPointerMove, { capture: true, passive: true });
    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("touchstart", onTouchStart, { capture: true, passive: true });
    document.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("touchend", onTouchEnd);
    document.addEventListener("touchcancel", onTouchEnd);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("focus", onFocus);
    return () => {
      cancelHold();
      uncover();
      marksOff();
      html.classList.remove("protect-media");
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointermove", onPointerMove, true);
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("touchstart", onTouchStart, true);
      document.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("touchend", onTouchEnd);
      document.removeEventListener("touchcancel", onTouchEnd);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  return null;
}
