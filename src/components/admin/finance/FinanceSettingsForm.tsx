"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/finance-shared";
import { useFollow } from "../useFollow";
import { callApi, centsToRupees, rupeesToCents, statusClass } from "./client-utils";

const METHODS = [
  {
    key: "SIMPLE",
    title: "Simple: money in − money out",
    text: "Profit = website sales + other income − every expense (stock purchases included). Easiest to follow. Best while you buy stock as you sell.",
  },
  {
    key: "COGS",
    title: "Accurate: cost of items sold",
    text: "Profit = sales − what the sold items cost you − running expenses. Stock you haven't sold yet isn't counted as a loss. Needs a cost price on every product.",
  },
] as const;

/** Owner: how profit is calculated, opening cash, monthly budgets. */
export default function FinanceSettingsForm({
  initial,
}: {
  initial: { profitMethod: "SIMPLE" | "COGS"; openingCashCents: number; budgets: Partial<Record<ExpenseCategory, number>> };
}) {
  const router = useRouter();
  const [method, setMethod] = useFollow(initial.profitMethod);
  const [opening, setOpening] = useFollow(centsToRupees(initial.openingCashCents || null));
  const [budgets, setBudgets] = useFollow<Record<string, string>>(
    Object.fromEntries(Object.entries(initial.budgets).map(([k, v]) => [k, centsToRupees(v)]))
  );
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const openingCashCents = opening.trim() ? rupeesToCents(opening) : 0;
    const budgetCents: Record<string, number> = {};
    for (const [k, v] of Object.entries(budgets)) {
      if (!v.trim()) continue;
      const c = rupeesToCents(v);
      if (!Number.isFinite(c) || c < 0) {
        setStatus({ kind: "error", text: `Check the budget for ${EXPENSE_CATEGORIES[k as ExpenseCategory]?.label}.` });
        return;
      }
      if (c > 0) budgetCents[k] = c;
    }
    if (!Number.isFinite(openingCashCents)) {
      setStatus({ kind: "error", text: "Check the opening cash amount." });
      return;
    }
    setBusy(true);
    setStatus(null);
    const res = await callApi("/api/admin/finance/settings", "PATCH", { profitMethod: method, openingCashCents, budgets: budgetCents });
    setBusy(false);
    if (!res.ok) setStatus({ kind: "error", text: res.error });
    else {
      setStatus({ kind: "ok", text: "Saved." });
      router.refresh();
    }
  }

  const label = "mb-1 block text-xs text-ink-soft";
  return (
    <form onSubmit={submit} className="card-panel space-y-6 p-5 text-sm">
      <fieldset>
        <legend className="font-serif text-xl">How profit is worked out</legend>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {METHODS.map((m) => (
            <label
              key={m.key}
              className={`cursor-pointer rounded-lg border p-4 transition ${method === m.key ? "border-ink bg-cream-dark/40" : "border-parchment hover:border-ink/30"}`}
            >
              <span className="flex items-center gap-2 font-medium">
                <input type="radio" name="method" className="h-4 w-4 accent-[#7a1f33]" checked={method === m.key} onChange={() => setMethod(m.key)} />
                {m.title}
              </span>
              <span className="mt-1.5 block text-xs leading-relaxed text-ink-soft">{m.text}</span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-ink-soft">Changing this changes every month&apos;s numbers (except reports already sent), so all partners are told.</p>
      </fieldset>

      <div>
        <h3 className="font-serif text-xl">Opening cash</h3>
        <p className="mt-1 text-xs text-ink-soft">Cash the business already had before you started recording here. Leave empty if none.</p>
        <div className="mt-2 max-w-xs">
          <label htmlFor="fs-opening" className={label}>Amount (Rs)</label>
          <input id="fs-opening" inputMode="decimal" className="field !py-2" value={opening} onChange={(e) => setOpening(e.target.value)} placeholder="0" />
        </div>
      </div>

      <div>
        <h3 className="font-serif text-xl">Monthly budgets</h3>
        <p className="mt-1 text-xs text-ink-soft">
          The most you want to spend each month on a category. The finance overview warns when a category goes over. Leave empty for no limit.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.entries(EXPENSE_CATEGORIES) as [ExpenseCategory, { label: string }][]).map(([key, c]) => (
            <div key={key}>
              <label htmlFor={`b-${key}`} className={label}>{c.label} (Rs)</label>
              <input
                id={`b-${key}`}
                inputMode="decimal"
                className="field !py-2"
                value={budgets[key] ?? ""}
                onChange={(e) => setBudgets((b) => ({ ...b, [key]: e.target.value }))}
                placeholder="No limit"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-parchment pt-4">
        <button type="submit" disabled={busy} className="btn-dark !px-5 !py-2 !text-[10px] disabled:opacity-50">
          {busy ? "Saving…" : "Save settings"}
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
