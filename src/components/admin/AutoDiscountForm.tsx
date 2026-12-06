"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const PRESETS = [
  { label: "Buy 2, save 10%", kind: "PERCENT", value: "10", minQuantity: "2", minSubtotal: "" },
  { label: "Buy 3, save 15%", kind: "PERCENT", value: "15", minQuantity: "3", minSubtotal: "" },
  { label: "Rs 500 off over Rs 5,000", kind: "FIXED", value: "500", minQuantity: "", minSubtotal: "5000" },
] as const;

/** Create an automatic discount: applied in the cart without a code. */
export default function AutoDiscountForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [value, setValue] = useState("");
  const [minQuantity, setMinQuantity] = useState("");
  const [minSubtotal, setMinSubtotal] = useState("");
  const [combines, setCombines] = useState(false);
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  function preset(p: (typeof PRESETS)[number]) {
    setName(p.label);
    setKind(p.kind);
    setValue(p.value);
    setMinQuantity(p.minQuantity);
    setMinSubtotal(p.minSubtotal);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    const num = (s: string) => (s.trim() === "" ? 0 : Math.round(Number(s)));
    try {
      const res = await fetch("/api/admin/auto-discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          kind,
          // Fixed amounts and minimums are typed in rupees, stored in paisa.
          value: kind === "FIXED" ? num(value) * 100 : num(value),
          minQuantity: num(minQuantity),
          minSubtotalCents: num(minSubtotal) * 100,
          combinesWithCoupons: combines,
          active: true,
          // Dates are Pakistan time: from the start of the first day to the end of the last.
          startsAt: startsOn ? `${startsOn}T00:00:00+05:00` : null,
          endsAt: endsOn ? `${endsOn}T23:59:59+05:00` : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const first = data?.fields ? Object.values(data.fields as Record<string, string[]>)[0]?.[0] : null;
        setStatus({ kind: "error", text: first || data?.error || "Could not create the discount." });
        return;
      }
      setStatus({ kind: "ok", text: `“${name}” is on. Shoppers see it in their cart automatically.` });
      setName("");
      setValue("");
      setMinQuantity("");
      setMinSubtotal("");
      setStartsOn("");
      setEndsOn("");
      setCombines(false);
      router.refresh();
    } catch {
      setStatus({ kind: "error", text: "Network error. Nothing was saved." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card-panel space-y-4 p-5 text-sm">
      <div>
        <h2 className="font-serif text-xl">New automatic discount</h2>
        <p className="mt-1 text-xs text-ink-soft">
          No code needed: it applies in the cart once the order qualifies, and the cart shows shoppers how close they are
          (&ldquo;Add 1 more item to get Buy 2, save 10%&rdquo;). If several qualify, the best one applies.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs">
        <span className="py-1 text-ink-soft">Quick start:</span>
        {PRESETS.map((p) => (
          <button key={p.label} type="button" onClick={() => preset(p)} className="rounded-full border border-parchment px-2.5 py-1 hover:border-ink/40">
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="ad-name" className="mb-1 block text-xs text-ink-soft">Name shoppers see</label>
          <input id="ad-name" className="field !py-2" required minLength={3} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Buy 2, save 10%" />
        </div>
        <div>
          <label htmlFor="ad-kind" className="mb-1 block text-xs text-ink-soft">Type</label>
          <select id="ad-kind" className="field !py-2" value={kind} onChange={(e) => setKind(e.target.value as "PERCENT" | "FIXED")}>
            <option value="PERCENT">Percent off</option>
            <option value="FIXED">Rupees off</option>
          </select>
        </div>
        <div>
          <label htmlFor="ad-value" className="mb-1 block text-xs text-ink-soft">{kind === "PERCENT" ? "Percent (1–90)" : "Amount (Rs)"}</label>
          <input id="ad-value" type="number" inputMode="numeric" className="field !py-2" required min={1} max={kind === "PERCENT" ? 90 : 100000} value={value} onChange={(e) => setValue(e.target.value)} />
        </div>
        <div>
          <label htmlFor="ad-qty" className="mb-1 block text-xs text-ink-soft">Minimum items in cart</label>
          <input id="ad-qty" type="number" inputMode="numeric" className="field !py-2" min={0} max={50} value={minQuantity} onChange={(e) => setMinQuantity(e.target.value)} placeholder="e.g. 2" />
        </div>
        <div>
          <label htmlFor="ad-min" className="mb-1 block text-xs text-ink-soft">Minimum order (Rs)</label>
          <input id="ad-min" type="number" inputMode="numeric" className="field !py-2" min={0} value={minSubtotal} onChange={(e) => setMinSubtotal(e.target.value)} placeholder="optional" />
        </div>
        <div>
          <label htmlFor="ad-start" className="mb-1 block text-xs text-ink-soft">Starts (optional)</label>
          <input id="ad-start" type="date" className="field !py-2" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
        </div>
        <div>
          <label htmlFor="ad-end" className="mb-1 block text-xs text-ink-soft">Ends (optional)</label>
          <input id="ad-end" type="date" className="field !py-2" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-2">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#7a1f33]" checked={combines} onChange={(e) => setCombines(e.target.checked)} />
        <span>
          Allow discount codes on top
          <span className="block text-[11px] text-ink-soft">Off (recommended): a shopper gets this or a code, whichever saves them more.</span>
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="btn-dark !px-4 !py-2 !text-[10px] disabled:opacity-50">
          {busy ? "Saving…" : "Create automatic discount"}
        </button>
        {status && (
          <p role="status" className={`text-xs ${status.kind === "ok" ? "text-emerald-800" : "text-wine"}`}>
            {status.text}
          </p>
        )}
      </div>
    </form>
  );
}
