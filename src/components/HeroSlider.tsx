"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type HeroSlide = {
  image: string;
  alt: string;
  /** Tailwind object-position classes, e.g. "object-[45%_20%] lg:object-[50%_18%]". */
  position: string;
  /** Desktop: which side the text sits on (the side without the model). */
  side: "left" | "right";
  /** Desktop text colour: "dark" ink on a light photo, "light" cream on a dark photo. Phones always use light text on a dark fade. */
  tone: "dark" | "light";
  eyebrow: string;
  title: string;
  /** Second line of the heading (shown upright, like the first). */
  titleItalic?: string;
  text: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
};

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
 * seamlessly, and can be swiped or dragged. The first slide's heading is the
 * page's H1.
 */
export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [ready, setReady] = useState(false);
  const [dragX, setDragX] = useState<number | null>(null);
  const drag = useRef<{ id: number; x: number } | null>(null);
  const frame = useRef<HTMLElement>(null);
  const prevRel = useRef<number[]>([]);

  useEffect(() => {
    setReady(true); // load the other slides' photos only after the first one
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setStopped(true);
    // The header turns to frosted glass over the hero; tell it the hero appeared/left.
    window.dispatchEvent(new Event("hero-change"));
    return () => {
      window.dispatchEvent(new Event("hero-change"));
    };
  }, []);

  // Autoplay is driven by the active progress bar's CSS animation: it advances
  // the slide when it ends, and pausing it (hover, focus, drag) pauses both.
  const playing = !stopped && !hovered && !focused && dragX === null && count > 1;

  const rels = slides.map((_, i) => relative(i, index, count));
  useEffect(() => {
    prevRel.current = rels;
  });

  const go = (to: number) => setIndex(((to % count) + count) % count);

  function onDown(e: React.PointerEvent) {
    if (count < 2 || drag.current || e.button !== 0 || (e.target as HTMLElement).closest("a,button")) return;
    drag.current = { id: e.pointerId, x: e.clientX };
    try {
      frame.current?.setPointerCapture(e.pointerId);
    } catch {
      // pointer already released; the drag still works without capture
    }
    setDragX(0);
  }
  function onMove(e: React.PointerEvent) {
    if (drag.current?.id !== e.pointerId) return;
    setDragX(e.clientX - drag.current.x);
  }
  function onUp(e: React.PointerEvent) {
    if (drag.current?.id !== e.pointerId) return;
    const width = frame.current?.clientWidth ?? 1;
    const d = e.clientX - drag.current.x;
    const threshold = Math.min(90, width * 0.15);
    if (d <= -threshold) go(index + 1);
    else if (d >= threshold) go(index - 1);
    drag.current = null;
    setDragX(null);
  }
  // The browser took the gesture over (e.g. a vertical page scroll on a phone):
  // snap back without changing slide. Its coordinates aren't reliable.
  function onCancel(e: React.PointerEvent) {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setDragX(null);
  }

  const active = slides[index];
  const darkUi = active.tone === "dark"; // desktop only: ink controls on light photos

  return (
    <section
      ref={frame}
      data-hero
      aria-roledescription="carousel"
      aria-label="Featured collections"
      className={`relative h-[78svh] max-h-[780px] min-h-[520px] touch-pan-y select-none overflow-hidden bg-cream-dark lg:h-[calc(100svh-164px)] lg:max-h-[860px] lg:min-h-[580px] ${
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
      {slides.map((slide, i) => {
        const rel = rels[i];
        const jumped = prevRel.current[i] !== undefined && Math.abs(prevRel.current[i] - rel) > 1;
        const isActive = rel === 0;
        const Heading = i === 0 ? "h1" : "h2";
        const right = slide.side === "right";
        const dark = slide.tone === "dark";
        return (
          <div
            key={slide.image}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={!isActive}
            inert={!isActive}
            className={`absolute inset-0 ${isActive && jumped ? "animate-fade-in" : ""}`}
            style={{
              transform: `translateX(calc(${rel * 100}% + ${dragX ?? 0}px))`,
              transition: dragX !== null || jumped ? "none" : EASE,
              visibility: Math.abs(rel) > 1 ? "hidden" : "visible",
            }}
          >
            {(i === 0 || ready) && (
              <Image
                src={slide.image}
                alt={slide.alt}
                fill
                preload={i === 0}
                loading={i === 0 ? undefined : "eager"}
                sizes="100vw"
                draggable={false}
                className={`object-cover ${slide.position}`}
              />
            )}

            {/* Legibility: dark fade under the text on phones; a soft wash on the text side on desktop */}
            <div className="absolute inset-x-0 bottom-0 h-[80%] bg-gradient-to-t from-ink/85 via-ink/45 to-transparent lg:hidden" />
            <div
              className={`absolute inset-y-0 hidden w-[58%] lg:block ${right ? "right-0 bg-gradient-to-l" : "left-0 bg-gradient-to-r"} ${
                dark ? "from-cream/85 via-cream/45 to-transparent" : "from-ink/70 via-ink/35 to-transparent"
              }`}
            />

            {/* Desktop: the text is anchored to the photo's empty side (the models stand in the middle ~30–60%) */}
            <div className="absolute inset-0 flex items-end lg:items-center">
              <div className="mx-auto w-full max-w-7xl px-5 pb-20 sm:px-8 sm:pb-24 lg:max-w-none lg:px-0 lg:pb-0">
                <div
                  key={isActive ? `on-${index}` : "off"}
                  className={`max-w-xl text-cream lg:max-w-none ${isActive ? "animate-fade-up" : ""} ${
                    right ? "lg:ml-[61%] lg:w-[33%]" : "lg:ml-[7%] lg:w-[36%]"
                  } ${dark ? "lg:text-ink" : "lg:text-cream"}`}
                >
                  <p
                    className={`text-[10.5px] font-medium uppercase tracking-[0.36em] text-cream/85 ${
                      dark ? "lg:text-gold" : "lg:text-cream/85"
                    }`}
                  >
                    {slide.eyebrow}
                  </p>
                  <Heading className="mt-4 font-serif text-[2.5rem] leading-[1.08] sm:text-6xl lg:text-[clamp(2.6rem,3.8vw,4.2rem)]">
                    {slide.title}
                    {slide.titleItalic && (
                      <>
                        <br />
                        <em className="font-normal">{slide.titleItalic}</em>
                      </>
                    )}
                  </Heading>
                  <p
                    className={`mt-5 max-w-md text-[15px] leading-relaxed text-cream/90 ${
                      dark ? "lg:text-ink-soft" : "lg:text-cream/90"
                    }`}
                  >
                    {slide.text}
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                    <Link
                      href={slide.primary.href}
                      className={dark ? "btn-light lg:bg-ink lg:text-cream lg:hover:bg-gold" : "btn-light"}
                    >
                      {slide.primary.label}
                    </Link>
                    {slide.secondary && (
                      <Link href={slide.secondary.href} className={`link-caps text-cream ${dark ? "lg:text-ink" : ""}`}>
                        {slide.secondary.label}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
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
              className={`absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center border transition lg:flex ${a.side} ${
                darkUi
                  ? "border-ink/20 bg-cream/60 text-ink hover:bg-ink hover:text-cream"
                  : "border-cream/30 bg-ink/20 text-cream hover:bg-cream hover:text-ink"
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d={a.path} />
              </svg>
            </button>
          ))}

          {/* Progress bars + pause */}
          <div
            className={`absolute inset-x-0 bottom-6 z-10 flex items-center justify-center gap-3 text-cream sm:bottom-8 ${
              darkUi ? "lg:text-ink" : ""
            }`}
          >
            {slides.map((slide, i) => (
              <button
                key={slide.image}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}: ${slide.eyebrow}`}
                aria-current={i === index}
                className="group py-3"
              >
                <span className="relative block h-[2px] w-9 overflow-hidden bg-current/30 sm:w-12">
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
