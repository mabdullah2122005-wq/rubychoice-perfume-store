"use client";

import Link from "next/link";
import { useState } from "react";
import { calculateBraSize, setPantyByBand, type BraResult } from "@/lib/size-charts";
import { sizeLabel } from "@/lib/catalog";

/** Shows a number like 33 or 33.5 (never 33.0000001). */
const fmt = (n: number) => String(Math.round(n * 10) / 10);

/** Two measurements → band + cup, with the working shown, sister sizes and a shop link. */
export default function BraSizeCalculator({ compact = false }: { compact?: boolean }) {
  const [unit, setUnit] = useState<"in" | "cm">("in");
  const [underbust, setUnderbust] = useState("");
  const [bust, setBust] = useState("");
  const [result, setResult] = useState<BraResult | null>(null);

  /** A measurement as typed (cm also shows the inches the maths uses). */
  const show = (inches: number) =>
    unit === "cm" ? `${fmt(inches * 2.54)} cm (${fmt(inches)} in)` : `${fmt(inches)} in`;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(calculateBraSize(Number(underbust), Number(bust), unit));
  }

  return (
    <div className={compact ? "" : "border border-parchment bg-surface p-5 sm:p-7"}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium">{compact ? "Bra size calculator" : "Your measurements"}</p>
          <div className="flex rounded-[2px] border border-parchment p-0.5 text-xs" role="group" aria-label="Units">
            {(["in", "cm"] as const).map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={unit === u}
                onClick={() => {
                  setUnit(u);
                  setResult(null);
                }}
                className={`rounded-[2px] px-3 py-1 transition ${unit === u ? "bg-ink text-cream" : "text-ink-soft"}`}
              >
                {u === "in" ? "Inches" : "cm"}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs text-ink-soft">
              <span className="font-medium text-ink">Underbust</span> (tape snug, right under your bust)
            </span>
            <input
              className="field"
              inputMode="decimal"
              type="number"
              step="0.5"
              min="0"
              required
              placeholder={unit === "in" ? "e.g. 33" : "e.g. 84"}
              value={underbust}
              onChange={(e) => setUnderbust(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-ink-soft">
              <span className="font-medium text-ink">Bust</span> (tape loose, across the fullest part)
            </span>
            <input
              className="field"
              inputMode="decimal"
              type="number"
              step="0.5"
              min="0"
              required
              placeholder={unit === "in" ? "e.g. 37" : "e.g. 94"}
              value={bust}
              onChange={(e) => setBust(e.target.value)}
            />
          </label>
        </div>
        <button type="submit" className="btn-primary w-full sm:w-auto">
          Find my size
        </button>
      </form>

      {result && (
        <div aria-live="polite" className="mt-5 bg-cream-dark p-4 sm:p-5">
          {result.ok ? (
            <>
              <p className="text-[10.5px] uppercase tracking-[0.2em] text-ink-soft">Your size</p>
              <p className="mt-1 text-3xl font-medium text-gold sm:text-4xl">{sizeLabel(result.size)}</p>

              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                Underbust {show(result.underIn)} → band <strong className="text-ink">{result.calcBand}</strong>.
                Bust {show(result.bustIn)} is about {Math.max(0, Math.round(result.bustIn - result.calcBand))} in more
                than the band → <strong className="text-ink">{result.calcCup}</strong> cup.
              </p>
              {result.note && <p className="mt-2 text-sm leading-relaxed text-ink">{result.note}</p>}

              {(result.sisterUp || result.sisterDown) && (
                <ul className="mt-3 space-y-1 text-sm text-ink-soft">
                  {result.sisterUp && (
                    <li>
                      Band feels <strong className="text-ink">tight</strong>? Try <strong className="text-ink">{sizeLabel(result.sisterUp)}</strong>.
                    </li>
                  )}
                  {result.sisterDown && (
                    <li>
                      Band feels <strong className="text-ink">loose</strong>? Try <strong className="text-ink">{sizeLabel(result.sisterDown)}</strong>.
                    </li>
                  )}
                  <li className="text-xs">These have the same cup size on a different band.</li>
                </ul>
              )}

              <p className="mt-3 text-sm text-ink-soft">
                In our bra &amp; panty sets, a {result.band} band comes with a{" "}
                <strong className="text-ink">{setPantyByBand[result.band]}</strong> panty.
              </p>
              <Link
                href={`/shop/bras?size=${encodeURIComponent(result.size)}`}
                className="btn-outline mt-4 !px-5 !py-2.5"
              >
                Shop bras in this size
              </Link>
            </>
          ) : (
            <p className="text-sm text-wine">{result.message}</p>
          )}
        </div>
      )}
    </div>
  );
}
