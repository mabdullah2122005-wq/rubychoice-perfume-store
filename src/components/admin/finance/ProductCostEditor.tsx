"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { callApi, centsToRupees, rupeesToCents, statusClass } from "./client-utils";

type P = { id: string; name: string; priceCents: number; costCents: number | null; sold: number };

const rs = (cents: number) => `Rs ${Math.round(cents / 100).toLocaleString("en-PK")}`;

/** What each product costs the business: powers "cost of items sold" profit and margins. */
export default function ProductCostEditor({ products }: { products: P[] }) {
  const router = useRouter();
  // Only what was typed: every other box shows the saved cost, also after the
  // page refreshes itself (new products, or a cost saved somewhere else).
  const [edits, setEdits] = useState<Record<string, string>>({});
  const shown = (p: P) => edits[p.id] ?? centsToRupees(p.costCents);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const changed = products.filter((p) => {
    const v = shown(p).trim();
    const cents = v === "" ? null : rupeesToCents(v);
    return cents !== p.costCents;
  });

  async function save() {
    const costs = [];
    for (const p of changed) {
      const v = shown(p).trim();
      const cents = v === "" ? null : rupeesToCents(v);
      if (cents !== null && (!Number.isFinite(cents) || cents < 0)) {
        setStatus({ kind: "error", text: `Check the cost of ${p.name}.` });
        return;
      }
      costs.push({ id: p.id, costCents: cents });
    }
    setBusy(true);
    setStatus(null);
    const res = await callApi("/api/admin/finance/costs", "PATCH", { costs });
    setBusy(false);
    if (!res.ok) setStatus({ kind: "error", text: res.error });
    else {
      setStatus({ kind: "ok", text: `Saved ${costs.length} cost price${costs.length === 1 ? "" : "s"}.` });
      router.refresh();
    }
  }

  return (
    <div className="text-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left">
          <thead>
            <tr className="border-b border-parchment text-[11px] uppercase tracking-[0.12em] text-ink-soft">
              <th className="px-5 py-2.5 font-medium">Product</th>
              <th className="px-4 py-2.5 font-medium">Selling price</th>
              <th className="px-4 py-2.5 font-medium">Your cost (Rs)</th>
              <th className="px-5 py-2.5 font-medium">Profit per piece</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-parchment/70">
            {products.map((p) => {
              const v = shown(p).trim();
              const cost = v === "" ? null : rupeesToCents(v);
              const margin = cost !== null && Number.isFinite(cost) ? p.priceCents - cost : null;
              return (
                <tr key={p.id}>
                  <td className="px-5 py-2.5">
                    {p.name}
                    {p.sold > 0 && <span className="block text-[11px] text-ink-soft">{p.sold} sold</span>}
                  </td>
                  <td className="px-4 py-2.5 tabular-nums">{rs(p.priceCents)}</td>
                  <td className="px-4 py-2.5">
                    <input
                      aria-label={`Cost of ${p.name}`}
                      inputMode="decimal"
                      className="field !w-28 !py-1.5"
                      value={shown(p)}
                      onChange={(e) => setEdits((s) => ({ ...s, [p.id]: e.target.value }))}
                      placeholder="not set"
                    />
                  </td>
                  <td className="px-5 py-2.5 tabular-nums">
                    {margin === null ? (
                      <span className="text-ink-soft">—</span>
                    ) : (
                      <span className={margin < 0 ? "text-wine" : ""}>
                        {rs(margin)}
                        <span className="ml-1.5 text-[11px] text-ink-soft">({p.priceCents ? Math.round((margin / p.priceCents) * 100) : 0}%)</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-parchment px-5 py-3">
        <button type="button" onClick={save} disabled={busy || changed.length === 0} className="btn-dark !px-5 !py-2 !text-[10px] disabled:opacity-50">
          {busy ? "Saving…" : changed.length ? `Save ${changed.length} change${changed.length === 1 ? "" : "s"}` : "No changes"}
        </button>
        {status && (
          <p role="status" className={`text-xs ${statusClass(status.kind)}`}>
            {status.text}
          </p>
        )}
      </div>
    </div>
  );
}
