"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";

export type Moment = {
  title: string;
  /** Short context line, e.g. "Lawn, chiffon & net". */
  note: string;
  image: string;
  /** Tailwind object-position class for the photo, optional. */
  position?: string;
  advice: string;
  shop: { href: string; label: string };
  alsoTry: { href: string; label: string }[];
};

const numerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

/**
 * "What to wear, for every moment": pick a moment (sheer lawn, a wedding, the
 * gym…) to see a photo, short advice and the collections to shop. Tabs are
 * scrolling chips on phones and a numbered list on desktop. Every panel is
 * in the HTML, so search engines read all of the advice.
 */
export default function MomentGuide({ moments, whatsappHref }: { moments: Moment[]; whatsappHref: string }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const list = useRef<HTMLDivElement>(null);

  function select(i: number, focus = false) {
    setActive(i);
    const tab = tabs.current[i];
    if (focus) tab?.focus();
    // Phones: keep the chosen chip in view inside the scrolling chip row.
    const row = list.current;
    if (tab && row && row.scrollWidth > row.clientWidth) {
      row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
    }
  }

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const step: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let next: number | null = null;
    if (e.key in step) next = (i + step[e.key] + moments.length) % moments.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = moments.length - 1;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
      {/* Moments: chips on phones, a numbered list on desktop */}
      <div
        ref={list}
        role="tablist"
        aria-label="Moments"
        className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:col-span-4 lg:mx-0 lg:flex-col lg:gap-0 lg:self-center lg:overflow-visible lg:border-t lg:border-parchment lg:px-0"
      >
        {moments.map((m, i) => {
          const on = i === active;
          return (
            <button
              key={m.title}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`moment-tab-${i}`}
              aria-selected={on}
              aria-controls={`moment-panel-${i}`}
              tabIndex={on ? 0 : -1}
              onClick={() => select(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`group shrink-0 whitespace-nowrap rounded-[2px] border px-4 py-2.5 text-left text-[11px] uppercase tracking-[0.18em] transition duration-300 lg:flex lg:w-full lg:items-center lg:gap-5 lg:whitespace-normal lg:rounded-none lg:border-0 lg:border-b lg:border-parchment lg:bg-transparent lg:px-0 lg:py-5 lg:normal-case lg:tracking-normal ${
                on
                  ? "border-ink bg-ink text-cream lg:text-gold"
                  : "border-parchment bg-surface text-ink-soft hover:border-ink/40 hover:text-ink lg:text-ink lg:hover:text-gold"
              }`}
            >
              <span className="hidden w-8 shrink-0 font-serif text-xl italic text-champagne lg:block" aria-hidden="true">
                {numerals[i]}
              </span>
              <span className="lg:flex-1">
                <span className="block lg:font-serif lg:text-[1.35rem] lg:leading-tight">{m.title}</span>
                <span className="mt-1 hidden text-xs text-ink-soft lg:block">{m.note}</span>
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                aria-hidden="true"
                className={`hidden shrink-0 transition duration-300 lg:block ${on ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-60"}`}
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          );
        })}
      </div>

      <div className="grid gap-8 md:grid-cols-2 md:items-center md:gap-10 lg:col-span-8 lg:gap-12">
        {/* Photo (cross-fades between moments) */}
        <div className="relative aspect-[4/5] overflow-hidden bg-cream-dark" aria-hidden="true">
          {moments.map((m, i) => (
            <Image
              key={m.image}
              src={m.image}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 400px"
              className={`object-cover transition duration-700 ease-out ${m.position ?? ""} ${
                i === active ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"
              }`}
            />
          ))}
          <span className="absolute left-4 top-4 bg-cream/90 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.22em] text-ink backdrop-blur">
            {moments[active].note}
          </span>
        </div>

        {/* Advice */}
        <div>
          {moments.map((m, i) => (
            <div
              key={m.title}
              role="tabpanel"
              id={`moment-panel-${i}`}
              aria-labelledby={`moment-tab-${i}`}
              hidden={i !== active}
              className={i === active ? "animate-fade-up" : ""}
            >
              <p className="eyebrow">What to wear</p>
              <h3 className="mt-3 font-serif text-[1.75rem] leading-tight sm:text-[2.2rem]">{m.title}</h3>
              <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{m.advice}</p>
              {m.alsoTry.length > 0 && (
                <div className="mt-6">
                  <p className="text-[10.5px] uppercase tracking-[0.22em] text-ink-soft">Also try</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {m.alsoTry.map((t) => (
                      <Link key={t.href} href={t.href} className="chip transition hover:border-ink/50 hover:text-ink">
                        {t.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              <Link href={m.shop.href} className="btn-dark mt-8">
                {m.shop.label}
              </Link>
            </div>
          ))}
          <p className="mt-8 border-t border-parchment pt-5 text-sm leading-relaxed text-ink-soft">
            Not sure what you need?{" "}
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold underline underline-offset-2 hover:text-gold-dark"
            >
              Ask us on WhatsApp
            </a>
            , in English or Urdu.
          </p>
        </div>
      </div>
    </div>
  );
}
