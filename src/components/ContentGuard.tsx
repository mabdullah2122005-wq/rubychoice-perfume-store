"use client";

import { useEffect } from "react";

/**
 * Storefront photo protection (mounted once in Storefront, never in admin):
 * - no right-click / long-press menu ("Save image as…") on photos or on
 *   anything marked `data-photo` (the photo boxes, the zoom viewer);
 * - photos can't be dragged out to the desktop;
 * - Ctrl/⌘+S ("Save page", which saves every photo) does nothing;
 * - `.protect-media` on <html> turns off the iPhone long-press image menu and
 *   image selection (see globals.css).
 * This stops casual saving only. Screenshots can't be blocked by any website;
 * that's what the faint marks (PhotoMark) are for.
 */
export default function ContentGuard() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("protect-media");

    const onPhoto = (t: EventTarget | null) =>
      t instanceof Element && (t.tagName === "IMG" || t.closest("[data-photo]") !== null);
    const blockOnPhoto = (e: Event) => {
      if (onPhoto(e.target)) e.preventDefault();
    };
    const blockSavePage = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "s") e.preventDefault();
    };

    document.addEventListener("contextmenu", blockOnPhoto);
    document.addEventListener("dragstart", blockOnPhoto);
    document.addEventListener("keydown", blockSavePage);
    return () => {
      html.classList.remove("protect-media");
      document.removeEventListener("contextmenu", blockOnPhoto);
      document.removeEventListener("dragstart", blockOnPhoto);
      document.removeEventListener("keydown", blockSavePage);
    };
  }, []);

  return null;
}
