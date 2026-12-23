"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CampaignPhoto, CampaignText, HERO_SHAPE, type Campaign } from "./Campaign";

const AUTOPLAY_MS = 6500;
const EASE = "transform 850ms cubic-bezier(0.33, 1, 0.68, 1)";

/** Position of slide i relative to the active one: 0 = on screen, -1 = just left, 1..n-2 = queued on the right. */
function relative(i: number, index: number, count: number) {
  const r = (((i - index) % count) + count) % count;
  return r === count - 1 && count > 2 ? -1 : r;
}

/**
 * Full-width hero carousel: slides advance on their own (paused on hover,
 * focus, or with the pause button; off for reduced-motion users), loop
 * seamlessly, and can be swiped or dragged. Each slide is a campaign photo with
 * its words on top (Campaign.tsx), or on phones in a cream panel under it
 * (--panel-h) with the progress bars; the whole photo opens the slide's page.
 * The slider starts right under the black notice: its top --nav-h runs behind
 * the see-through navigation bar, so it must be the first thing on its page.
 * `heading` is the page's H1, for screen readers and search engines.
 */
export default function HeroSlider({ slides, heading }: { slides: Campaign[]; heading: string }) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [ready, setReady] = useState(false);
  const [moved, setMoved] = useState(false); // the words glide in on every slide but the one the page opens with
  const [dragX, setDragX] = useState<number | null>(null);
  // A drag starts only once the pointer has moved a little, so a plain tap on
  // a banner still opens its link; a real drag never does.
  const drag = useRef<{ id: number; x: number; moving: boolean } | null>(null);
  const noClickUntil = useRef(0);
  const frame = useRef<HTMLElement>(null);
  const prevRel = useRef<number[]>([]);

  useEffect(() => {
    setReady(true); // load the other slides' photos only after the first one
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setStopped(true);
    return () => {
      window.dispatchEvent(new Event("hero-change"));
    };
  }, []);

  // The navigation bar is clear glass over the slider, with light text on a
  // dark photo (data-tone): tell it the slider appeared, left or changed slide.
  useEffect(() => {
    window.dispatchEvent(new Event("hero-change"));
  }, [index]);

  // Autoplay is driven by the active progress bar's CSS animation: it advances
  // the slide when it ends, and pausing it (hover, focus, drag) pauses both.
  const playing = !stopped && !hovered && !focused && dragX === null && count > 1;

  const rels = slides.map((_, i) => relative(i, index, count));
  useEffect(() => {
    prevRel.current = rels;
  });

  const go = (to: number) => {
    setMoved(true);
    setIndex(((to % count) + count) % count);
  };

  // A swipe that ends over a banner must not open it.
  const skipAfterSwipe = (e: React.MouseEvent) => {
    if (performance.now() < noClickUntil.current) e.preventDefault();
  };

  function onDown(e: React.PointerEvent) {
    const target = e.target as HTMLElement;
    if (count < 2 || drag.current || e.button !== 0 || target.closest("button, a:not([data-slide-link])")) return;
    drag.current = { id: e.pointerId, x: e.clientX, moving: false };
  }
  function onMove(e: React.PointerEvent) {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moving) {
      if (Math.abs(dx) < 8) return;
      d.moving = true;
      try {
        frame.current?.setPointerCapture(e.pointerId);
      } catch {
        // pointer already released; the drag still works without capture
      }
    }
    setDragX(dx);
  }
  function onUp(e: React.PointerEvent) {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moving) return; // a tap: let the link open
    noClickUntil.current = performance.now() + 400;
    const width = frame.current?.clientWidth ?? 1;
    const dx = e.clientX - d.x;
    const threshold = Math.min(90, width * 0.15);
    if (dx <= -threshold) go(index + 1);
    else if (dx >= threshold) go(index - 1);
    setDragX(null);
  }
  // The browser took the gesture over (e.g. a vertical page scroll on a phone):
  // snap back without changing slide. Its coordinates aren't reliable.
  function onCancel(e: React.PointerEvent) {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setDragX(null);
  }

  return (
    <section
      ref={frame}
      data-hero
      data-tone={slides[index].tone}
      aria-roledescription="carousel"
      aria-label="Featured collections"
      className={`relative -mt-[var(--nav-h)] box-content h-[calc(110vw+var(--panel-h))] w-full pt-[var(--nav-h)] [--behind-nav:var(--nav-h)] [--panel-h:15rem] sm:aspect-[2400/1100] sm:h-auto sm:max-h-[1000px] sm:[--panel-h:0px] touch-pan-y select-none overflow-hidden bg-cream-dark ${
        dragX !== null ? "cursor-grabbing" : "cursor-grab"
      }`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
    >
      <h1 className="sr-only">{heading}</h1>

      {slides.map((slide, i) => {
        const rel = rels[i];
        const jumped = prevRel.current[i] !== undefined && Math.abs(prevRel.current[i] - rel) > 1;
        const isActive = rel === 0;
        const frameProps = {
          role: "group",
          "aria-roledescription": "slide",
          "aria-label": `${i + 1} of ${count}`,
          "aria-hidden": !isActive,
          inert: !isActive,
          className: `absolute inset-0 ${isActive && jumped ? "animate-fade-in" : ""}`,
          style: {
            transform: `translateX(calc(${rel * 100}% + ${dragX ?? 0}px))`,
            transition: dragX !== null || jumped ? "none" : EASE,
            visibility: Math.abs(rel) > 1 ? ("hidden" as const) : ("visible" as const),
          },
        };

        return (
          <div key={slide.photo} {...frameProps}>
            {/* The whole photo opens the collection too; keyboard users get the button instead */}
            <Link
              href={slide.cta.href}
              data-slide-link
              draggable={false}
              tabIndex={-1}
              className="absolute inset-x-0 top-0 bottom-[var(--panel-h)] block"
              onClick={skipAfterSwipe}
            >
              {(i === 0 || ready) && <CampaignPhoto photo={slide.photo} alt={slide.alt} shape={HERO_SHAPE} priority={i === 0} />}
            </Link>
            <CampaignText
              key={isActive ? "on" : "off"}
              campaign={slide}
              large
              panel
              animate={isActive && moved}
              data-slide-link
              draggable={false}
              onClick={skipAfterSwipe}
            />
          </div>
        );
      })}

      {count > 1 && (
        <>
          {/* Arrows (desktop) */}
          {[
            { dir: -1, label: "Previous slide", path: "M15 5l-7 7 7 7", side: "left-4 xl:left-6" },
            { dir: 1, label: "Next slide", path: "M9 5l7 7-7 7", side: "right-4 xl:right-6" },
          ].map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => go(index + a.dir)}
              aria-label={a.label}
              className={`absolute top-[calc(50%+var(--nav-h)/2)] z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center border border-ink/10 bg-cream/80 text-ink transition hover:bg-ink hover:text-cream lg:flex ${a.side}`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d={a.path} />
              </svg>
            </button>
          ))}

          {/* Progress bars + pause: at the foot of the words panel on phones, so
              nothing covers the photo; from 640px on a small cream pill over it */}
          <div className="absolute bottom-1.5 left-5 z-10 flex items-center gap-3 text-ink sm:bottom-4 sm:left-1/2 sm:-translate-x-1/2 sm:rounded-full sm:bg-cream/80 sm:px-4 sm:backdrop-blur-sm lg:bottom-5">
            {slides.map((slide, i) => (
              <button
                key={slide.photo}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}: ${slide.eyebrow}`}
                aria-current={i === index}
                className="group py-3"
              >
                <span className="relative block h-[2px] w-9 overflow-hidden bg-current/30 sm:w-10">
                  {i === index &&
                    (stopped ? (
                      <span className="absolute inset-0 bg-current" />
                    ) : (
                      <span
                        key={index}
                        className="animate-hero-progress absolute inset-y-0 left-0 bg-current"
                        style={{ animationDuration: `${AUTOPLAY_MS}ms`, animationPlayState: playing ? "running" : "paused" }}
                        onAnimationEnd={() => go(index + 1)}
                      />
                    ))}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setStopped((s) => !s)}
              aria-label={stopped ? "Play slideshow" : "Pause slideshow"}
              className="ml-1 flex h-8 w-8 items-center justify-center opacity-80 transition hover:opacity-100"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                {stopped ? <path d="M7 4.5v15l12-7.5z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
              </svg>
            </button>
          </div>
        </>
      )}
    </section>
  );
}
