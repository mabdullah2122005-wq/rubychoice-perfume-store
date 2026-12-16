"use client";

import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * Where a banner's button sits, in % of that picture: `y` is its middle (so a
 * button that hits its minimum size grows evenly up and down), `x` its left
 * edge ("left") or its middle ("center").
 */
export type ButtonSpot = { x: number; y: number; align: "left" | "center" };

/**
 * A finished campaign banner: the words are part of the picture and the whole
 * banner is one link. The button is a real link drawn over the gap the picture
 * leaves for it. Phones get a tall version.
 */
export type BannerSlide = {
  kind: "banner";
  /** Wide version, 2400×1100, shown from 640px up. */
  image: string;
  /** Tall phone version, 1080×1800. */
  mobileImage: string;
  /** What the picture's words say, for screen readers and search engines. */
  alt: string;
  href: string;
  /** Short name for the slide buttons, e.g. "Nightwear". */
  label: string;
  /** "dark" = ink, claret on hover (.btn-dark); "claret" = claret, darker on hover (.btn-primary). */
  cta: { label: string; style: "dark" | "claret"; desktop: ButtonSpot; phone: ButtonSpot };
};

export type TextSlide = {
  kind?: "text";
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

export type HeroSlide = TextSlide | BannerSlide;

const isBanner = (s: HeroSlide): s is BannerSlide => s.kind === "banner";
const slideName = (s: HeroSlide) => (isBanner(s) ? s.label : s.eyebrow);

const BANNER = { w: 2400, h: 1100, mw: 1080, mh: 1800 };

/** <picture> with the tall banner on phones and the wide one from 640px up. */
function BannerPicture({ slide, first }: { slide: BannerSlide; first: boolean }) {
  const common = { alt: slide.alt, sizes: "100vw" };
  const {
    props: { srcSet: wide },
  } = getImageProps({ ...common, src: slide.image, width: BANNER.w, height: BANNER.h });
  const {
    props: { srcSet: tall, ...rest },
  } = getImageProps({ ...common, src: slide.mobileImage, width: BANNER.mw, height: BANNER.mh });
  return (
    <picture>
      <source media="(min-width: 640px)" srcSet={wide} sizes="100vw" />
      <source srcSet={tall} sizes="100vw" />
      <img
        {...rest}
        alt={slide.alt}
        draggable={false}
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : "auto"}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </picture>
  );
}

/**
 * The banner's button. Its layer has the picture's own shape and is centred the
 * way object-cover centres the picture, so the button keeps its spot at any
 * width (also when a very wide screen trims the picture's top and bottom). It
 * is sized in container units, so it scales with the words in the picture,
 * with a floor so it never gets too small to read or tap.
 */
function BannerButton({ slide, onClick }: { slide: BannerSlide; onClick: (e: React.MouseEvent) => void }) {
  const { label, style, desktop, phone } = slide.cta;
  const spot = {
    "--px": `${phone.x}%`,
    "--py": `${phone.y}%`,
    "--dx": `${desktop.x}%`,
    "--dy": `${desktop.y}%`,
  } as React.CSSProperties;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/2 aspect-[1080/1800] -translate-y-1/2 @container sm:aspect-[2400/1100]">
      <Link
        href={slide.href}
        data-slide-link
        draggable={false}
        onClick={onClick}
        style={spot}
        className={`pointer-events-auto absolute top-(--py) left-(--px) -translate-y-1/2 px-[2.4em] py-[1.27em] text-[length:max(10px,2.78cqw)] leading-[1.45] whitespace-nowrap sm:top-(--dy) sm:left-(--dx) sm:px-[3em] sm:py-[1.5em] sm:text-[length:max(9px,0.833cqw)] ${
          phone.align === "center" ? "-translate-x-1/2" : ""
        } ${desktop.align === "center" ? "sm:-translate-x-1/2" : "sm:translate-x-0"} ${
          style === "claret" ? "btn-primary" : "btn-dark"
        }`}
      >
        {label}
      </Link>
    </div>
  );
}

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
 * page's H1; when every slide is a banner (words inside the picture), `heading`
 * is the page's H1 instead, for screen readers and search engines.
 */
export default function HeroSlider({ slides, heading }: { slides: HeroSlide[]; heading?: string }) {
  const count = slides.length;
  const banners = slides.every(isBanner);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [ready, setReady] = useState(false);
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

  const active = slides[index];
  const darkUi = !isBanner(active) && active.tone === "dark"; // desktop only: ink controls on light photos

  // Banners keep their own shape (nothing is cropped away); text slides fill the screen.
  const size = banners
    ? "aspect-[1080/1800] sm:aspect-[2400/1100] sm:max-h-[880px]"
    : "h-[78svh] max-h-[780px] min-h-[520px] lg:h-[calc(100svh-164px)] lg:max-h-[860px] lg:min-h-[580px]";

  return (
    <section
      ref={frame}
      data-hero
      aria-roledescription="carousel"
      aria-label="Featured collections"
      className={`relative w-full ${size} touch-pan-y select-none overflow-hidden bg-cream-dark ${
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
      {banners && heading && <h1 className="sr-only">{heading}</h1>}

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

        if (isBanner(slide)) {
          return (
            <div key={slide.image} {...frameProps}>
              {(i === 0 || ready) && (
                <>
                  {/* The whole picture opens the collection too; keyboard users get the button instead */}
                  <Link
                    href={slide.href}
                    data-slide-link
                    draggable={false}
                    tabIndex={-1}
                    className="absolute inset-0 block"
                    onClick={skipAfterSwipe}
                  >
                    <BannerPicture slide={slide} first={i === 0} />
                  </Link>
                  <BannerButton slide={slide} onClick={skipAfterSwipe} />
                </>
              )}
            </div>
          );
        }

        const Heading = i === 0 ? "h1" : "h2";
        const right = slide.side === "right";
        const dark = slide.tone === "dark";
        return (
          <div key={slide.image} {...frameProps}>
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
                banners
                  ? "border-ink/10 bg-cream/80 text-ink hover:bg-ink hover:text-cream"
                  : darkUi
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
          {/* Banners: a small cream pill keeps the controls readable on any picture */}
          <div
            className={
              banners
                ? "absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 rounded-full bg-cream/80 px-4 text-ink backdrop-blur-sm sm:bottom-4 lg:bottom-5"
                : `absolute inset-x-0 bottom-6 z-10 flex items-center justify-center gap-3 text-cream sm:bottom-8 ${darkUi ? "lg:text-ink" : ""}`
            }
          >
            {slides.map((slide, i) => (
              <button
                key={slide.image}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}: ${slideName(slide)}`}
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
