"use client";

import Link from "@/components/admin/AdminLink";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  type ExpenseCategory,
  type IncomeCategory,
  type PaymentMethodKey,
} from "@/lib/finance-shared";
import { callApi, centsToRupees, rupeesToCents, statusClass, uploadFile } from "./client-utils";

export type EntryInitial = {
  id: string;
  type: "EXPENSE" | "INCOME";
  date: string;
  category: string;
  description: string;
  amountCents: number;
  method: string;
  vendor: string;
  paidByPartnerId: string | null;
  recurring: boolean;
  file: { id: string; name: string } | null;
};

/** Add (or edit) an expense or money that came in outside the website. */
export default function FinanceEntryForm({
  partners,
  today,
  initial,
  cancelHref,
}: {
  partners: { id: string; name: string }[];
  today: string;
  initial?: EntryInitial;
  cancelHref?: string;
}) {
  const router = useRouter();
  const editing = Boolean(initial);
  const [type, setType] = useState<"EXPENSE" | "INCOME">(initial?.type ?? "EXPENSE");
  const [amount, setAmount] = useState(centsToRupees(initial?.amountCents));
  const [date, setDate] = useState(initial?.date ?? today);
  const [category, setCategory] = useState<string>(initial?.category ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [method, setMethod] = useState<PaymentMethodKey>((initial?.method as PaymentMethodKey) ?? "CASH");
  const [vendor, setVendor] = useState(initial?.vendor ?? "");
  const [paidBy, setPaidBy] = useState<string>(initial?.paidByPartnerId ?? "");
  const [recurring, setRecurring] = useState(initial?.recurring ?? false);
  const [file, setFile] = useState<{ id: string; name: string } | null>(initial?.file ?? null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const categories =
    type === "EXPENSE"
      ? (Object.entries(EXPENSE_CATEGORIES) as [ExpenseCategory, { label: string; hint: string }][])
      : (Object.entries(INCOME_CATEGORIES) as [IncomeCategory, { label: string; hint: string }][]);
  const hint = categories.find(([k]) => k === category)?.[1].hint;

  function switchType(next: "EXPENSE" | "INCOME") {
    setType(next);
    setCategory("");
    if (next === "INCOME") setPaidBy("");
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setUploading(true);
    setStatus(null);
    const res = await uploadFile(f);
    setUploading(false);
    if (res.ok) setFile({ id: res.id, name: res.name });
    else setStatus({ kind: "error", text: res.error });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amountCents = rupeesToCents(amount);
    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      setStatus({ kind: "error", text: "Enter the amount in rupees." });
      return;
    }
    if (!category) {
      setStatus({ kind: "error", text: "Pick a category." });
      return;
    }
    setBusy(true);
    setStatus(null);
    const res = await callApi(editing ? `/api/admin/finance/entries/${initial!.id}` : "/api/admin/finance/entries", editing ? "PATCH" : "POST", {
      type,
      date,
      category,
      description,
      amountCents,
      method,
      vendor,
      paidByPartnerId: type === "EXPENSE" && paidBy ? paidBy : null,
      recurring,
      fileId: file?.id ?? null,
    });
    setBusy(false);
    if (!res.ok) {
      setStatus({ kind: "error", text: res.error });
      return;
    }
    if (editing && cancelHref) {
      router.push(cancelHref);
      router.refresh();
      return;
    }
    setStatus({ kind: "ok", text: `Saved. All partners can see it now.` });
    setAmount("");
    setDescription("");
    setVendor("");
    setRecurring(false);
    setFile(null);
    router.refresh();
  }

  const label = "mb-1 block text-xs text-ink-soft";
  return (
    <form id="entry-form" onSubmit={submit} className="card-panel scroll-mt-20 space-y-4 p-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl">{editing ? "Edit record" : "Add a record"}</h2>
        <div className="inline-flex rounded-full border border-parchment p-0.5 text-xs" role="group" aria-label="Type">
          {(
            [
              ["EXPENSE", "Money spent"],
              ["INCOME", "Money received"],
            ] as const
          ).map(([key, text]) => (
            <button
              key={key}
              type="button"
              aria-pressed={type === key}
              onClick={() => switchType(key)}
              className={`rounded-full px-3.5 py-1.5 transition ${type === key ? "bg-ink text-cream" : "text-ink-soft hover:text-ink"}`}
            >
              {text}
            </button>
          ))}
        </div>
      </div>
      {type === "INCOME" && (
        <p className="-mt-1 text-xs text-ink-soft">
          Only for money that came in <b>outside the website</b> (WhatsApp sales, wholesale, refunds). Website orders are counted automatically.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="fe-amount" className={label}>Amount (Rs)</label>
          <input id="fe-amount" inputMode="decimal" className="field !py-2 text-base font-medium" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 4500" />
        </div>
        <div>
          <label htmlFor="fe-date" className={label}>Date</label>
          <input id="fe-date" type="date" className="field !py-2" required max={today} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="fe-cat" className={label}>Category</label>
          <select id="fe-cat" className="field !py-2" required value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Choose…</option>
            {categories.map(([key, c]) => (
              <option key={key} value={key}>
                {c.label}
              </option>
            ))}
          </select>
          {hint && <p className="mt-1 text-[11px] text-ink-soft">{hint}</p>}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="fe-desc" className={label}>What was it for?</label>
          <input id="fe-desc" className="field !py-2" required minLength={2} maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={type === "EXPENSE" ? "e.g. 200 gift boxes" : "e.g. 3 sets sold on WhatsApp"} />
        </div>
        <div>
          <label htmlFor="fe-vendor" className={label}>{type === "EXPENSE" ? "Paid to (optional)" : "Received from (optional)"}</label>
          <input id="fe-vendor" className="field !py-2" maxLength={100} value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder={type === "EXPENSE" ? "Supplier / shop" : "Customer / shop"} />
        </div>
        <div>
          <label htmlFor="fe-method" className={label}>{type === "EXPENSE" ? "Paid by" : "Received by"}</label>
          <select id="fe-method" className="field !py-2" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethodKey)}>
            {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        {type === "EXPENSE" && (
          <div className="sm:col-span-2">
            <label htmlFor="fe-paidby" className={label}>Whose money paid for it?</label>
            <select id="fe-paidby" className="field !py-2" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
              <option value="">Business money</option>
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} paid from own pocket
                </option>
              ))}
            </select>
            {paidBy && <p className="mt-1 text-[11px] text-ink-soft">The business now owes this partner this amount (added to their balance).</p>}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          {file ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-cream-dark px-3 py-1 text-xs">
              📎 {file.name}
              <button type="button" onClick={() => setFile(null)} className="text-wine hover:underline" aria-label="Remove attachment">
                remove
              </button>
            </span>
          ) : (
            <label className="btn-outline cursor-pointer !px-3 !py-1.5 !text-[10px]">
              {uploading ? "Uploading…" : "Attach receipt / bill"}
              <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} disabled={uploading} />
            </label>
          )}
          <span className="text-[11px] text-ink-soft">Photo or PDF, up to 4 MB</span>
        </div>
        <label className="flex cursor-pointer items-start gap-2">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#7a1f33]" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} />
          <span>
            Repeats every month
            <span className="block text-[11px] text-ink-soft">Added again automatically each month on the same date (rent, salaries, apps).</span>
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || uploading} className="btn-dark !px-5 !py-2 !text-[10px] disabled:opacity-50">
          {busy ? "Saving…" : editing ? "Save changes" : "Save"}
        </button>
        {editing && cancelHref && (
          <Link href={cancelHref} className="text-xs text-ink-soft hover:text-ink">
            Cancel
          </Link>
        )}
        {status && (
          <p role="status" className={`text-xs ${statusClass(status.kind)}`}>
            {status.text}
          </p>
        )}
      </div>
    </form>
  );
}
