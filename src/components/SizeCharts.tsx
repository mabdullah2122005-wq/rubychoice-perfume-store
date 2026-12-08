"use client";

import { useState } from "react";
import { BANDS, CUPS, braBands, bustFor, letterSizes, toCm } from "@/lib/size-charts";

type Unit = "in" | "cm";

// Tight padding on phones so every column fits on a 360px screen.
const th = "px-1 py-2.5 text-center text-[10px] font-medium uppercase tracking-[0.1em] text-ink-soft sm:px-3 sm:text-[10.5px] sm:tracking-[0.14em]";
const td = "px-1 py-2.5 text-center tabular-nums sm:px-3";

/** Inches / cm switch shared by both charts. */
function UnitSwitch({ unit, onChange }: { unit: Unit; onChange: (u: Unit) => void }) {
  return (
    <div className="inline-flex rounded-[2px] border border-parchment bg-surface p-0.5 text-xs" role="group" aria-label="Units">
      {(["in", "cm"] as const).map((u) => (
        <button
          key={u}
          type="button"
          aria-pressed={unit === u}
          onClick={() => onChange(u)}
          className={`rounded-[2px] px-3 py-1 transition ${unit === u ? "bg-ink text-cream" : "text-ink-soft hover:text-ink"}`}
        >
          {u === "in" ? "Inches" : "cm"}
        </button>
      ))}
    </div>
  );
}

/** The example highlighted in the bra chart: underbust 33–34 + bust 37 = 34C. */
const EXAMPLE = { band: 34, cup: "C" };

/**
 * Bra size chart as one lookup table: find your underbust row, go across to
 * the number closest to your bust, read the cup at the top.
 */
export function BraChart() {
  const [unit, setUnit] = useState<Unit>("in");
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <ol className="space-y-1 text-sm text-ink-soft">
          <li><span className="font-medium text-ink">1.</span> Find your <span className="text-ink">underbust</span> (small numbers) in the first column.</li>
          <li><span className="font-medium text-ink">2.</span> Go across that row to the number closest to your <span className="text-ink">bust</span>.</li>
          <li><span className="font-medium text-ink">3.</span> Read your cup at the top.</li>
        </ol>
        <UnitSwitch unit={unit} onChange={setUnit} />
      </div>

      <div className="mt-4 overflow-x-auto border border-parchment bg-surface">
        <table className="w-full text-sm">
          <caption className="sr-only">
            Bra size chart: underbust gives the band, bust measurement gives the cup ({unit === "in" ? "inches" : "cm"})
          </caption>
          <thead className="bg-cream-dark">
            <tr>
              <th scope="col" className={`${th} pl-3 text-left`}>
                <span className="block text-[13px] font-semibold tracking-normal text-ink">Band</span>
                <span className="normal-case tracking-normal">underbust</span>
              </th>
              {CUPS.map((c) => (
                <th key={c} scope="col" className={th}>
                  <span className="block text-[13px] font-semibold tracking-normal text-ink">{c}</span>
                  <span className="normal-case tracking-normal">bust</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-parchment">
            {braBands.map((r) => (
              <tr key={r.band}>
                <th scope="row" className="py-2 pl-3 pr-1 text-left font-normal sm:px-3">
                  <span className="block font-semibold">{r.band}</span>
                  <span className="block whitespace-nowrap text-[11px] tabular-nums text-ink-soft">
                    {unit === "in" ? r.underbustIn : r.underbustCm} {unit}
                  </span>
                </th>
                {CUPS.map((c, i) => {
                  const example = r.band === EXAMPLE.band && c === EXAMPLE.cup;
                  const inches = bustFor(r.band, i);
                  return (
                    <td
                      key={c}
                      className={`${td} ${example ? "bg-gold font-medium text-cream" : ""}`}
                      title={`${r.band}${c}`}
                    >
                      {unit === "in" ? inches : toCm(inches)}
                      <span className="sr-only"> {unit === "in" ? "inches" : "cm"} = size {r.band}{c}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-soft">
        <span className="mr-1.5 inline-block h-2.5 w-2.5 bg-gold align-middle" aria-hidden="true" />
        Example: underbust {unit === "in" ? "33 in" : "84 cm"} and bust {unit === "in" ? "37 in" : "94 cm"} → size{" "}
        <strong className="text-ink">34C</strong>. Round to the nearest whole {unit === "in" ? "inch" : "cm"} first.
        We make bands {BANDS[0]}–{BANDS[BANDS.length - 1]} and cups A–DD.
      </p>
    </div>
  );
}

/** S–4XL chart for panties, nightwear, shapewear and camisoles. */
export function LetterChart() {
  const [unit, setUnit] = useState<Unit>("in");
  const cm = unit === "cm";
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <ul className="grid gap-1 text-sm text-ink-soft">
          <li><span className="font-medium text-ink">Panties &amp; shapewear:</span> choose by your hips.</li>
          <li><span className="font-medium text-ink">Nightwear &amp; camisoles:</span> choose by your bust.</li>
          <li><span className="font-medium text-ink">Between two sizes?</span> Pick the bigger one.</li>
        </ul>
        <UnitSwitch unit={unit} onChange={setUnit} />
      </div>
      <div className="mt-4 overflow-x-auto border border-parchment bg-surface">
        <table className="w-full text-sm">
          <caption className="sr-only">S to 4XL size chart ({cm ? "cm" : "inches"})</caption>
          <thead className="bg-cream-dark">
            <tr>
              <th scope="col" className={`${th} pl-3 text-left`}>Size</th>
              <th scope="col" className={th}>Bust</th>
              <th scope="col" className={th}>Waist</th>
              <th scope="col" className={th}>Hips</th>
              <th scope="col" className={th}>Bra band</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-parchment">
            {letterSizes.map((r) => (
              <tr key={r.size}>
                <th scope="row" className="py-2.5 pl-3 pr-1 text-left font-semibold sm:px-3">{r.size}</th>
                <td className={td}>{cm ? r.bustCm : r.bustIn}</td>
                <td className={td}>{cm ? r.waistCm : r.waistIn}</td>
                <td className={td}>{cm ? r.hipCm : r.hipIn}</td>
                <td className={`${td} text-ink-soft`}>{r.band}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-soft">
        All measurements in {cm ? "cm" : "inches"}, taken on the body (not the garment). In our bra &amp;
        panty sets, the panty is matched to your bra band as shown in the last column.
      </p>
    </div>
  );
}
