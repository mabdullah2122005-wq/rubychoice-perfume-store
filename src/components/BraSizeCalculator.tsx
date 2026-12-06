"use client";

import Link from "next/link";
import { useState } from "react";
import { calculateBraSize, setPantyByBand, type BraResult } from "@/lib/size-charts";

/** Two measurements → band + cup, with sister sizes and a shop link. */
export default function BraSizeCalculator({ compact = false }: { compact?: boolean }) {
  const [unit, setUnit] = useState<"in" | "cm">("in");
  const [underbust, setUnderbust] = useState("");
  const [bust, setBust] = useState("");
  const [result, setResult] = useState<BraResult | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(calculateBraSize(Number(underbust), Number(bust), unit));
  }

  return (
    <div className={compact ? "" : "card-panel p-5 sm:p-7"}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium">Your measurements</p>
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
            <span className="mb-1 block text-xs text-ink-soft">1. Underbust (snug, just under the bust)</span>
            <input
              className="field"
              inputMode="decimal"
              type="number"
              step="0.5"
              min="0"
              required
              placeholder={unit === "in" ? "e.g. 32" : "e.g. 81"}
              value={underbust}
              onChange={(e) => setUnderbust(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-ink-soft">2. Bust (loosely, across the fullest part)</span>
            <input
              className="field"
              inputMode="decimal"
              type="number"
              step="0.5"
              min="0"
              required
              placeholder={unit === "in" ? "e.g. 35" : "e.g. 89"}
              value={bust}
              onChange={(e) => setBust(e.target.value)}
            />
          </label>
        </div>
        <button type="submit" className="btn-primary w-full sm:w-auto">
          Calculate my size
        </button>
      </form>

      {result && (
        <div aria-live="polite" className="mt-5 rounded-[2px] bg-cream-dark p-4 sm:p-5">
          {result.ok ? (
            <>
              <p className="text-xs uppercase tracking-wider text-ink-soft">Your suggested size</p>
              <p className="mt-1 font-serif text-4xl text-gold-dark">{result.size}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                If the band feels tight, try <strong>{result.sisterUp || "one band size up"}</strong>; if
                the cups gape, try <strong>{result.sisterDown || "one band size down"}</strong>. These
                &ldquo;sister sizes&rdquo; hold the same cup volume. In our sets, a {result.band} band comes with a{" "}
                <strong>{setPantyByBand[result.band] ?? "matching"}</strong> panty.
              </p>
              <Link
                href={`/shop/bras?size=${encodeURIComponent(result.size)}`}
                className="btn-outline mt-4 !px-5 !py-2.5"
              >
                Shop bras in {result.size}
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
