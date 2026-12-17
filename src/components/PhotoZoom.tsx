"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PhotoMark from "./PhotoMark";

const MAX_ZOOM = 4;
const TAP_ZOOM = 2.5;

type Point = { x: number; y: number };
/** Scale + offset (px from the centre) of the photo. */
type View = { s: number; x: number; y: number };
const FIT: View = { s: 1, x: 0, y: 0 };

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Keep the zoom in range and the photo's edges from coming away from the screen edges. */
function clampView(v: View, w: number, h: number, aspect: number): View {
  const s = Math.min(MAX_ZOOM, Math.max(1, v.s));
  if (s <= 1.01) return FIT;
  const imgW = Math.min(w, h * aspect);
  const imgH = imgW / aspect;
  const mx = Math.max(0, (imgW * s - w) / 2);
  const my = Math.max(0, (imgH * s - h) / 2);
  return { s, x: Math.min(mx, Math.max(-mx, v.x)), y: Math.min(my, Math.max(-my, v.y)) };
}

/**
 * Full-screen photo viewer with zoom, opened by tapping a product photo.
 * Phones: pinch or double-tap to zoom, drag to move around, swipe to change
 * photo. Computers: click or scroll-wheel to zoom at the pointer, drag to
 * move, ‹ › or arrow keys to change photo, + / − buttons or keys. Esc or ✕
 * closes, reporting the photo last shown so the gallery can follow.
 * The hidden marks (PhotoMark) cover it too. A native modal <dialog> portalled
 * to <body>, so it also opens over the quick view (itself a modal dialog).
 */
export default function PhotoZoom({
  photos,
  start,
  label,
  onClose,
}: {
  photos: string[];
  start: number;
  label: string;
  onClose: (index: number) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  const [view, setView] = useState<View>(FIT);
  const [animate, setAnimate] = useState(false);
  const [swipeX, setSwipeX] = useState(0);
  const [touch] = useState(() => window.matchMedia("(pointer: coarse)").matches);
  const many = photos.length > 1;

  // Read inside pointer/wheel handlers, so kept in refs.
  const viewRef = useRef<View>(FIT);
  const aspectRef = useRef(0.8);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef({ start: FIT, p0: { x: 0, y: 0 }, d0: 1, m0: { x: 0, y: 0 }, moved: false, pinched: false });
  const lastTap = useRef<{ t: number; p: Point } | null>(null);

  const apply = useCallback((v: View, anim: boolean) => {
    const el = stageRef.current;
    const next = el ? clampView(v, el.clientWidth, el.clientHeight, aspectRef.current) : FIT;
    viewRef.current = next;
    setAnimate(anim);
    setView(next);
  }, []);

  /** Zoom to scale `s`, keeping the photo point under `at` (px from the centre) where it is. */
  const zoomTo = useCallback(
    (s: number, at: Point = { x: 0, y: 0 }, from: View = viewRef.current, anim = true) => {
      const k = s / from.s;
      apply({ s, x: at.x - k * (at.x - from.x), y: at.y - k * (at.y - from.y) }, anim);
    },
    [apply]
  );

  const rel = useCallback((e: { clientX: number; clientY: number }): Point => {
    const r = stageRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  }, []);

  // Open as a modal, lock the page behind.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.focus();
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, []);

  // Scroll-wheel / trackpad zoom at the pointer (needs a non-passive listener).
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const v = viewRef.current;
      zoomTo(v.s * Math.exp(-e.deltaY * 0.0015), rel(e), v, false);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomTo, rel]);

  function show(i: number) {
    setIndex((i + photos.length) % photos.length);
    viewRef.current = FIT;
    setAnimate(false);
    setView(FIT);
    setSwipeX(0);
  }

  function toggleAt(p: Point) {
    if (viewRef.current.s > 1) apply(FIT, true);
    else zoomTo(TAP_ZOOM, p, FIT);
  }

  /** (Re)start a gesture from the fingers now down: one = pan/swipe/tap, two = pinch. */
  function begin() {
    const pts = [...pointers.current.values()];
    const g = gesture.current;
    g.start = viewRef.current;
    if (pts.length >= 2) {
      g.d0 = dist(pts[0], pts[1]) || 1;
      g.m0 = mid(pts[0], pts[1]);
      g.pinched = true;
      g.moved = true;
    } else if (pts.length === 1) {
      g.p0 = pts[0];
    }
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as Element).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (pointers.current.size === 0) {
      gesture.current.moved = false;
      gesture.current.pinched = false;
    }
    pointers.current.set(e.pointerId, rel(e));
    begin();
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, rel(e));
    const pts = [...pointers.current.values()];
    const g = gesture.current;
    if (pts.length >= 2) {
      const s = g.start.s * (dist(pts[0], pts[1]) / g.d0);
      const k = Math.min(MAX_ZOOM, Math.max(1, s)) / g.start.s;
      const m = mid(pts[0], pts[1]);
      apply({ s: g.start.s * k, x: m.x - k * (g.m0.x - g.start.x), y: m.y - k * (g.m0.y - g.start.y) }, false);
      return;
    }
    const dx = pts[0].x - g.p0.x;
    const dy = pts[0].y - g.p0.y;
    if (!g.moved && Math.hypot(dx, dy) < 6) return;
    g.moved = true;
    if (g.start.s > 1) apply({ s: g.start.s, x: g.start.x + dx, y: g.start.y + dy }, false);
    else if (many && !g.pinched) {
      setAnimate(false);
      setSwipeX(dx);
    }
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(e.pointerId)) return;
    const g = gesture.current;
    // One finger still down after a pinch: carry on as a pan from here.
    if (pointers.current.size > 0) {
      begin();
      return;
    }
    const p = rel(e);
    if (e.type === "pointerup" && !g.moved) {
      // A tap: mouse click zooms in/out; on touch it takes a double-tap.
      if (e.pointerType === "mouse") return toggleAt(p);
      const now = performance.now();
      const last = lastTap.current;
      if (last && now - last.t < 320 && dist(p, last.p) < 40) {
        lastTap.current = null;
        toggleAt(p);
      } else lastTap.current = { t: now, p };
      return;
    }
    const dx = p.x - g.p0.x;
    const dy = p.y - g.p0.y;
    if (e.type === "pointerup" && many && !g.pinched && g.start.s === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
      show(index + (dx < 0 ? 1 : -1));
      return;
    }
    setAnimate(true);
    setSwipeX(0);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    // React events bubble through portals: keep the gallery behind from moving too.
    e.stopPropagation();
    if (many && e.key === "ArrowRight") {
      e.preventDefault();
      show(index + 1);
    } else if (many && e.key === "ArrowLeft") {
      e.preventDefault();
      show(index - 1);
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomTo(view.s * 1.5);
    } else if (e.key === "-") {
      e.preventDefault();
      zoomTo(view.s / 1.5);
    } else if (e.key === "0") {
      apply(FIT, true);
    }
  }

  const round =
    "flex items-center justify-center rounded-full bg-cream/90 text-ink shadow-md shadow-black/10 transition hover:bg-ink hover:text-cream disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
  const zoomed = view.s > 1;

  return createPortal(
    <dialog
      ref={dialogRef}
      data-photo-zoom
      aria-label={`${label}: zoom`}
      tabIndex={-1}
      style={{ outline: "none" }}
      onClose={(e) => {
        // Don't let the quick view's own onClose see this (React bubbles it).
        e.stopPropagation();
        onClose(index);
      }}
      onKeyDown={onKeyDown}
      className="m-0 h-full max-h-none w-full max-w-none bg-cream p-0 text-ink"
    >
      <div className="flex h-full flex-col" data-photo>
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <span className="min-w-16 text-[12px] tabular-nums tracking-wide text-ink-soft" aria-live="polite">
            {many ? `${index + 1} / ${photos.length}` : ""}
          </span>
          <p className="truncate text-center font-serif text-[15px] sm:text-lg">{label}</p>
          <div className="flex min-w-16 justify-end">
            <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close zoom" className={`${round} h-10 w-10`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>

        <div
          ref={stageRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="relative min-h-0 flex-1 touch-none select-none overflow-hidden bg-cream-dark"
          style={{ cursor: zoomed ? "grab" : "zoom-in" }}
        >
          <div
            className="absolute inset-0 will-change-transform"
            style={{
              transform: `translate3d(${view.x + swipeX}px, ${view.y}px, 0) scale(${view.s})`,
              transition: animate ? "transform 220ms ease-out" : "none",
            }}
          >
            <Image
              key={photos[index]}
              src={photos[index]}
              alt={`${label}${many ? `, photo ${index + 1} of ${photos.length}` : ""}`}
              fill
              sizes="100vw"
              draggable={false}
              className="animate-fade-in object-contain"
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth && img.naturalHeight) aspectRef.current = img.naturalWidth / img.naturalHeight;
              }}
            />
          </div>
          <PhotoMark />
          {many && (
            <>
              <button type="button" onClick={() => show(index - 1)} aria-label="Previous photo" className={`${round} absolute left-3 top-1/2 z-10 h-11 w-11 -translate-y-1/2 sm:left-5`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M15 6l-6 6 6 6" />
                </svg>
              </button>
              <button type="button" onClick={() => show(index + 1)} aria-label="Next photo" className={`${round} absolute right-3 top-1/2 z-10 h-11 w-11 -translate-y-1/2 sm:right-5`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </>
          )}
        </div>

        <div className="flex items-center justify-center gap-3 px-4 py-3">
          <button type="button" onClick={() => zoomTo(view.s / 1.5)} disabled={!zoomed} aria-label="Zoom out" className={`${round} h-10 w-10`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M8 11h6M20 20l-4-4" />
            </svg>
          </button>
          <span className="min-w-40 text-center text-[12px] tracking-wide text-ink-soft">
            {zoomed ? `${Math.round(view.s * 100)}%` : touch ? "Pinch or double-tap to zoom" : "Click or scroll to zoom"}
          </span>
          <button type="button" onClick={() => zoomTo(view.s * 1.5)} disabled={view.s >= MAX_ZOOM} aria-label="Zoom in" className={`${round} h-10 w-10`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M8 11h6M11 8v6M20 20l-4-4" />
            </svg>
          </button>
        </div>
      </div>
    </dialog>,
    document.body
  );
}
