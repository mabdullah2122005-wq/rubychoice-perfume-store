"use client";

import { useState } from "react";

type Point = { label: string; tip: string; cents: number; orders: number };

// One series → one colour (a claret step validated for the white surface),
// no legend box (the panel title names it). Thin columns with a 4px rounded
// cap, hairline grid, a value label on the peak only; hover/focus shows each
// column's value; the table view below carries every number.
const SERIES = "#9b3550";
const SERIES_HOVER = "#b0495f";

const rs = (rupees: number) => `Rs ${Math.round(rupees).toLocaleString("en-PK")}`;

function niceStep(raw: number) {
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
}

export default function SalesChart({ points }: { points: Point[] }) {
  const [active, setActive] = useState<number | null>(null);
  const values = points.map((p) => p.cents / 100);
  const max = Math.max(...values, 0);
  const step = max > 0 ? niceStep(max / 4) : 1000;
  // Headroom so the peak's label never runs off the top of the plot.
  let top = max > 0 ? Math.ceil(max / step) * step : 4000;
  if (max > 0 && max / top > 0.88) top += step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(v);
  const compact = top >= 10_000;
  const tick = (v: number) =>
    v === 0 ? "0" : compact ? `${v >= 1_000_000 ? `${+(v / 1_000_000).toFixed(1)}M` : `${+(v / 1000).toFixed(1)}K`}` : v.toLocaleString("en-PK");
  const peak = max > 0 ? values.indexOf(max) : -1;
  const n = points.length;
  const labelEvery = n > 16 ? Math.ceil(n / 7) : n > 8 ? 2 : 1;
  const a = active !== null ? points[active] : null;

  return (
    <div>
      <div className="flex gap-2">
        {/* Y axis */}
        <div className="relative h-52 w-12 shrink-0 text-right text-[10.5px] tabular-nums text-ink-soft" aria-hidden="true">
          {ticks.map((v) => (
            <span key={v} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(v / top) * 100}%` }}>
              {tick(v)}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          {/* Plot */}
          <div className="relative h-52" onPointerLeave={() => setActive(null)}>
            {ticks.map((v) => (
              <div
                key={v}
                className={`absolute inset-x-0 h-px ${v === 0 ? "bg-[#cfc5b8]" : "bg-[#efe9e1]"}`}
                style={{ bottom: `${(v / top) * 100}%` }}
                aria-hidden="true"
              />
            ))}
            <div className="absolute inset-0 flex items-end">
              {points.map((p, i) => {
                const h = (values[i] / top) * 100;
                const on = active === i;
                return (
                  <button
                    key={i}
                    type="button"
                    className="relative flex h-full min-w-0 flex-1 items-end justify-center outline-none focus-visible:bg-cream-dark/60"
                    onPointerEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    aria-label={`${p.tip}: ${rs(values[i])}, ${p.orders} order${p.orders === 1 ? "" : "s"}`}
                  >
                    {i === peak && (
                      <span
                        className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[10.5px] font-medium text-ink"
                        style={{ bottom: `calc(${h}% + 4px)` }}
                      >
                        {tick(values[i])}
                      </span>
                    )}
                    <span
                      className="block rounded-t-[4px] transition-colors"
                      style={{
                        width: `min(24px, calc(100% - 2px))`,
                        height: values[i] > 0 ? `max(${h}%, 2px)` : 0,
                        background: on ? SERIES_HOVER : SERIES,
                      }}
                    />
                  </button>
                );
              })}
            </div>

            {/* Tooltip */}
            {a && active !== null && (
              <div
                role="status"
                className="pointer-events-none absolute top-0 z-10 min-w-[130px] rounded-md border border-parchment bg-surface px-3 py-2 text-xs shadow-lg"
                style={{
                  left: `${((active + 0.5) / n) * 100}%`,
                  transform: `translateX(${active / n < 0.2 ? "0" : active / n > 0.8 ? "-100%" : "-50%"})`,
                }}
              >
                <p className="text-sm font-semibold text-ink">{rs(a.cents / 100)}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-ink-soft">
                  <span className="inline-block h-0.5 w-3 rounded-full" style={{ background: SERIES }} />
                  {a.tip} · {a.orders} order{a.orders === 1 ? "" : "s"}
                </p>
              </div>
            )}
          </div>

          {/* X axis */}
          <div className="mt-2 flex h-4 text-[10.5px] text-ink-soft" aria-hidden="true">
            {points.map((p, i) => (
              <span key={i} className="relative min-w-0 flex-1">
                {i % labelEvery === 0 && (
                  <span className="absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap">{p.label}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {max === 0 && <p className="mt-3 text-center text-sm text-ink-soft">No sales in this period yet.</p>}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-xs text-ink-soft hover:text-ink">View as table</summary>
        <div className="mt-2 max-h-72 overflow-y-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-parchment text-[11px] uppercase tracking-[0.12em] text-ink-soft">
                <th className="py-1.5 font-medium">Period</th>
                <th className="py-1.5 text-right font-medium">Orders</th>
                <th className="py-1.5 text-right font-medium">Sales</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {points.map((p, i) => (
                <tr key={i} className="border-b border-parchment/60">
                  <td className="py-1.5">{p.tip}</td>
                  <td className="py-1.5 text-right">{p.orders}</td>
                  <td className="py-1.5 text-right">{rs(p.cents / 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
