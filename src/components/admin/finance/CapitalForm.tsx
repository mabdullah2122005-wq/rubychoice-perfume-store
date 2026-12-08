"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PAYMENT_METHODS, type PaymentMethodKey } from "@/lib/finance-shared";
import { callApi, rupeesToCents, statusClass } from "./client-utils";

/** A partner put money into the business, or took money out (their payout). */
export default function CapitalForm({
  partners,
  today,
  defaultPartnerId,
}: {
  partners: { id: string; name: string }[];
  today: string;
  defaultPartnerId?: string;
}) {
  const router = useRouter();
  const [partnerId, setPartnerId] = useState(defaultPartnerId ?? partners[0]?.id ?? "");
  const [kind, setKind] = useState<"CONTRIBUTION" | "WITHDRAWAL">("CONTRIBUTION");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState<PaymentMethodKey>("CASH");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amountCents = rupeesToCents(amount);
    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      setStatus({ kind: "error", text: "Enter the amount in rupees." });
      return;
    }
    setBusy(true);
    setStatus(null);
    const res = await callApi("/api/admin/finance/capital", "POST", { partnerId, kind, amountCents, date, method, note });
    setBusy(false);
    if (!res.ok) {
      setStatus({ kind: "error", text: res.error });
      return;
    }
    setStatus({ kind: "ok", text: "Saved and shared with all partners." });
    setAmount("");
    setNote("");
    router.refresh();
  }

  if (partners.length === 0) return null;
  const label = "mb-1 block text-xs text-ink-soft";
  return (
    <form onSubmit={submit} className="card-panel space-y-4 p-5 text-sm">
      <div>
        <h2 className="font-serif text-xl">Money in / money out by a partner</h2>
        <p className="mt-1 text-xs text-ink-soft">
          <b>Put in</b>: a partner adds their own money to the business (investment). <b>Took out</b>: a partner takes money for themselves
          (their profit payout). This is not an expense.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="cap-partner" className={label}>Partner</label>
          <select id="cap-partner" className="field !py-2" value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="cap-kind" className={label}>What happened</label>
          <select id="cap-kind" className="field !py-2" value={kind} onChange={(e) => setKind(e.target.value as "CONTRIBUTION" | "WITHDRAWAL")}>
            <option value="CONTRIBUTION">Put money into the business</option>
            <option value="WITHDRAWAL">Took money out of the business</option>
          </select>
        </div>
        <div>
          <label htmlFor="cap-amount" className={label}>Amount (Rs)</label>
          <input id="cap-amount" inputMode="decimal" className="field !py-2 font-medium" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 50000" />
        </div>
        <div>
          <label htmlFor="cap-date" className={label}>Date</label>
          <input id="cap-date" type="date" className="field !py-2" required max={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label htmlFor="cap-method" className={label}>How</label>
          <select id="cap-method" className="field !py-2" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethodKey)}>
            {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="cap-note" className={label}>Note (optional)</label>
          <input id="cap-note" className="field !py-2" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. November profit payout" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="btn-dark !px-5 !py-2 !text-[10px] disabled:opacity-50">
          {busy ? "Saving…" : "Save"}
        </button>
        {status && (
          <p role="status" className={`text-xs ${statusClass(status.kind)}`}>
            {status.text}
          </p>
        )}
      </div>
    </form>
  );
}
