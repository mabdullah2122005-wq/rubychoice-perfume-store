"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { COURIERS } from "@/lib/couriers";

type Row = { line: number; text: string; order?: string; tracking?: string; ok: boolean; message: string };

// Admin → Orders → Add tracking numbers. Check first (nothing is saved), then
// save: every order is marked shipped and its customer is told.
export default function BulkShipForm() {
  const router = useRouter();
  const [courier, setCourier] = useState("");
  const [other, setOther] = useState("");
  const [lines, setLines] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const courierName = courier === "Other" ? other.trim() : courier;

  async function run(dryRun: boolean) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/orders/bulk-ship", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courierName, lines, dryRun }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      setRows(data.rows);
      setChecked(dryRun);
      if (!dryRun) {
        setLines("");
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const ready = rows?.filter((r) => r.ok && !r.message.startsWith("Already")).length ?? 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
        <label className="block text-xs uppercase tracking-wider text-ink-soft">
          Courier
          <select
            className="field mt-1 text-sm normal-case tracking-normal"
            value={courier}
            onChange={(e) => {
              setCourier(e.target.value);
              setChecked(false);
            }}
          >
            <option value="" disabled>
              Choose…
            </option>
            {COURIERS.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
            <option value="Other">Other…</option>
          </select>
          {courier === "Other" && (
            <input className="field mt-2 text-sm normal-case" placeholder="Courier name" maxLength={60} value={other} onChange={(e) => setOther(e.target.value)} />
          )}
        </label>
        <label className="block text-xs uppercase tracking-wider text-ink-soft">
          One order per line: order number and tracking number
          <textarea
            className="field mt-1 min-h-[180px] font-mono text-sm normal-case tracking-normal"
            placeholder={"RC-482917  123456789012\nRC-571752  123456789013"}
            value={lines}
            onChange={(e) => {
              setLines(e.target.value);
              setChecked(false);
            }}
          />
          <span className="mt-1 block normal-case tracking-normal">
            Copy the two columns from the courier&apos;s booking sheet or Excel and paste them here. Spaces, commas or tabs between
            them are all fine.
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy || !courierName || !lines.trim()} onClick={() => run(true)} className="btn-outline !px-4 !py-2 !text-[10px]">
          {busy && !checked ? "Checking…" : "Check lines"}
        </button>
        <button
          type="button"
          disabled={busy || !checked || ready === 0}
          onClick={() => run(false)}
          className="btn-dark !px-4 !py-2 !text-[10px]"
        >
          {busy && checked ? "Saving…" : `Ship ${ready || ""} & tell customers`}
        </button>
        <span className="text-xs text-ink-soft">Check first: nothing is saved until you press the second button.</span>
      </div>
      {error && <p className="text-sm text-wine">{error}</p>}

      {rows && (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-parchment text-left text-[11px] uppercase tracking-wider text-ink-soft">
              <th className="py-2 pr-3">Line</th>
              <th className="py-2 pr-3">Order</th>
              <th className="py-2 pr-3">Tracking</th>
              <th className="py-2">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.line} className="border-b border-parchment/60">
                <td className="py-2 pr-3 text-ink-soft">{r.line}</td>
                <td className="py-2 pr-3 font-mono">{r.order ?? "—"}</td>
                <td className="py-2 pr-3 font-mono">{r.tracking ?? "—"}</td>
                <td className={`py-2 ${r.ok ? "text-emerald-800" : "text-wine"}`}>{r.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
