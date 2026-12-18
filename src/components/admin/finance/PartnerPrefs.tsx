"use client";

import { useState } from "react";
import { useFollow } from "../useFollow";
import { callApi, statusClass } from "./client-utils";

type Prefs = { emailOrders: boolean; emailMoney: boolean; emailStore: boolean; dailySummary: boolean; monthlyReport: boolean };

const OPTIONS: { key: keyof Prefs; label: string; note: string }[] = [
  { key: "emailOrders", label: "New orders", note: "An email the moment an order comes in" },
  { key: "emailMoney", label: "Money changes", note: "Expenses, partner money in/out, share changes" },
  { key: "emailStore", label: "Store changes", note: "Low stock, price changes, cancellations, staff, store on/off" },
  { key: "dailySummary", label: "Morning summary", note: "Every morning: yesterday's orders, sales and everything that happened" },
  { key: "monthlyReport", label: "Monthly report", note: "On the 1st: last month's profit, expenses and each partner's share" },
];

/** Which emails a partner gets. Everything is always visible in the admin activity feed. */
export default function PartnerPrefs({ partnerId, name, initial }: { partnerId: string; name: string; initial: Prefs }) {
  const [prefs, setPrefs] = useFollow<Prefs>(initial);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function toggle(key: keyof Prefs, value: boolean) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    setStatus(null);
    const res = await callApi(`/api/admin/finance/partners/${partnerId}`, "PATCH", next);
    if (!res.ok) {
      setPrefs(prefs);
      setStatus({ kind: "error", text: res.error });
    } else setStatus({ kind: "ok", text: "Saved." });
  }

  return (
    <div className="space-y-2.5 text-sm">
      <p className="text-xs text-ink-soft">{name === "you" ? "Emails you get:" : `Emails ${name} gets:`}</p>
      {OPTIONS.map((o) => (
        <label key={o.key} className="flex cursor-pointer items-start gap-2.5">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#7a1f33]" checked={prefs[o.key]} onChange={(e) => toggle(o.key, e.target.checked)} />
          <span>
            {o.label}
            <span className="block text-[11px] text-ink-soft">{o.note}</span>
          </span>
        </label>
      ))}
      {status && (
        <p role="status" className={`text-xs ${statusClass(status.kind)}`}>
          {status.text}
        </p>
      )}
    </div>
  );
}
