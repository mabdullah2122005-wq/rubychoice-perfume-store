"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const AUTOPLAY_MS = 6000;

// The homepage shows the fit finder right above this slider, so the fit
// message comes last here.
const slides = [
  {
    image: "/products/lingerie/categories/sets.svg",
    bg: "from-[#f6eff8] to-[#e7dcef]",
    eyebrow: "Complete privacy",
    title: "Plain packaging. Nothing on the box says what's inside.",
    text: "Every order ships in a plain, unbranded mailer with no product details on the outside. Shop with complete peace of mind.",
    cta: { label: "How we deliver", href: "/shipping" },
  },
  {
    image: "/products/lingerie/categories/panties.svg",
    bg: "from-[#fdf1ec] to-[#f6dcd3]",
    eyebrow: "Easy exchanges",
    title: "Wrong size? Exchange it within 7 days.",
    text: "Unworn items with their tags attached can be exchanged for another size. Message us on WhatsApp and we'll arrange it.",
    cta: { label: "Exchange policy", href: "/returns" },
  },
  {
    image: "/products/lingerie/categories/nightwear.svg",
    bg: "from-[#fbf3ef] to-[#efe1da]",
    eyebrow: "Cash on Delivery",
    title: "Pay only when your order arrives",
    text: "Cash on Delivery anywhere in Pakistan, free delivery on orders over Rs 3,000, and updates on WhatsApp.",
    cta: { label: "Start shopping", href: "/shop" },
  },
  {
    image: "/products/lingerie/categories/bras.svg",
    bg: "from-[#fbeef0] to-[#f3d9dd]",
    eyebrow: "The right fit",
    title: "Sizes 30A to 44DD, and S to 4XL.",
    text: "Not sure of your size? Our bra size calculator suggests your size plus sister sizes, and our team can help on WhatsApp.",
    cta: { label: "Find my size", href: "/size-guide" },
  },
];

export default function StorySlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [dragX, setDragX] = useState<number | null>(null);
  const drag = useRef<{ pointerId: number; startX: number } | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const last = slides.length - 1;

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || dragX !== null) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [paused, reducedMotion, dragX]);

  function onDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("a,button")) return;
    drag.current = { pointerId: e.pointerId, startX: e.clientX };
    frame.current?.setPointerCapture(e.pointerId);
    setDragX(0);
  }
  function onMove(e: React.PointerEvent) {
    if (!drag.current || e.pointerId !== drag.current.pointerId) return;
    let d = e.clientX - drag.current.startX;
    if ((index === 0 && d > 0) || (index === last && d < 0)) d *= 0.3;
    setDragX(d);
  }
  function onUp(e: React.PointerEvent) {
    if (!drag.current || e.pointerId !== drag.current.pointerId) return;
    const width = frame.current?.clientWidth ?? 1;
    const d = e.clientX - drag.current.startX;
    const threshold = Math.min(80, width * 0.12);
    if (d <= -threshold && index < last) setIndex(index + 1);
    else if (d >= threshold && index > 0) setIndex(index - 1);
    drag.current = null;
    setDragX(null);
  }

  const dragging = dragX !== null;

  return (
    <section
      ref={frame}
      aria-roledescription="carousel"
      aria-label="What sets Ruby Choice apart"
      className={`relative touch-pan-y select-none overflow-hidden ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div
        className="flex"
        style={{
          transform: `translateX(calc(-${index * 100}% + ${dragX ?? 0}px))`,
          transition: dragging || reducedMotion ? "none" : "transform 700ms cubic-bezier(0.33,1,0.68,1)",
        }}
      >
        {slides.map((slide, i) => (
          <div
            key={slide.eyebrow}
            className={`w-full shrink-0 bg-gradient-to-br ${slide.bg}`}
            aria-hidden={i !== index}
          >
            <div className="mx-auto grid min-h-[340px] max-w-6xl items-center gap-6 px-6 py-12 sm:min-h-[400px] sm:px-10 md:grid-cols-[1.2fr_1fr]">
              <div className="max-w-lg">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">{slide.eyebrow}</p>
                <h2 className="mt-3 font-serif text-3xl leading-tight sm:text-4xl md:text-5xl">{slide.title}</h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">{slide.text}</p>
                <Link href={slide.cta.href} tabIndex={i === index ? 0 : -1} className="btn-primary mt-6">
                  {slide.cta.label}
                </Link>
              </div>
              <div className="relative mx-auto hidden aspect-[4/5] w-full max-w-[300px] md:block">
                <Image src={slide.image} alt="" fill sizes="300px" draggable={false} className="object-contain" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
        {slides.map((slide, i) => (
          <button
            key={slide.eyebrow}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Go to slide ${i + 1} of ${slides.length}`}
            aria-current={i === index}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === index ? "w-6 bg-gold" : "w-2 bg-gold/30 hover:bg-gold/60"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
