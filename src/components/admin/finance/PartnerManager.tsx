"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { equalShares } from "@/lib/finance-shared";
import { useFollow } from "../useFollow";
import { callApi, statusClass } from "./client-utils";

type Row = {
  key: string;
  id?: string;
  name: string;
  email: string;
  phone: string;
  share: string; // percent as typed
  active: boolean;
  joinedOn: string;
};

let seq = 0;
const newKey = () => `n${++seq}`;
const bpsToPct = (bps: number) => String(Number((bps / 100).toFixed(2)));
const pctToBps = (s: string) => Math.round(Number(s.replace(/[%\s]/g, "")) * 100);

/** Owner: names, emails and profit shares of every partner, saved together. */
export default function PartnerManager({
  partners,
  defaultJoinedOn,
}: {
  partners: { id: string; name: string; email: string; phone: string; shareBps: number; active: boolean; joinedOn: string }[];
  defaultJoinedOn: string;
}) {
  const router = useRouter();
  const blank = (shareBps: number, key = newKey()): Row => ({
    key,
    name: "",
    email: "",
    phone: "",
    share: bpsToPct(shareBps),
    active: true,
    joinedOn: defaultJoinedOn,
  });
  const [rows, setRows] = useFollow<Row[]>(
    partners.length
      ? partners.map((p) => ({ key: p.id, id: p.id, name: p.name, email: p.email, phone: p.phone, share: bpsToPct(p.shareBps), active: p.active, joinedOn: p.joinedOn }))
      : equalShares(3).map((bps, i) => blank(bps, `first-${i}`)) // fixed keys: same on server and browser
  );
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const total = rows.filter((r) => r.active).reduce((s, r) => s + (pctToBps(r.share) || 0), 0);
  const totalOk = total === 10_000;

  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  function splitEqually() {
    const active = rows.filter((r) => r.active);
    const shares = equalShares(active.length);
    let i = 0;
    setRows((rs) => rs.map((r) => (r.active ? { ...r, share: bpsToPct(shares[i++]) } : { ...r, share: "0" })));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!totalOk) {
      setStatus({ kind: "error", text: `Shares add up to ${(total / 100).toFixed(2)}%. They must add up to exactly 100%.` });
      return;
    }
    setBusy(true);
    setStatus(null);
    const res = await callApi("/api/admin/finance/partners", "PUT", {
      partners: rows.map((r) => ({
        ...(r.id ? { id: r.id } : {}),
        name: r.name,
        email: r.email,
        phone: r.phone,
        shareBps: r.active ? pctToBps(r.share) || 0 : 0,
        active: r.active,
        joinedOn: r.joinedOn,
      })),
    });
    setBusy(false);
    if (!res.ok) {
      setStatus({ kind: "error", text: res.error });
      return;
    }
    setStatus({ kind: "ok", text: "Saved. Every partner was told about the change by email." });
    router.refresh();
  }

  const label = "mb-1 block text-[11px] text-ink-soft";
  return (
    <form onSubmit={save} className="card-panel space-y-4 p-5 text-sm">
      <div>
        <h2 className="font-serif text-xl">Partners &amp; shares</h2>
        <p className="mt-1 text-xs text-ink-soft">
          Each partner gets this share of the profit (or loss) every month. Shares of active partners must add up to 100%. A partner&apos;s email gets
          the order alerts, daily summary and monthly report.
        </p>
      </div>

      <ul className="space-y-3">
        {rows.map((r, i) => (
          <li key={r.key} className={`rounded-lg border p-3 ${r.active ? "border-parchment" : "border-dashed border-parchment bg-cream-dark/40"}`}>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1.3fr_1.6fr_1fr_0.7fr_1fr]">
              <div>
                <label htmlFor={`p-name-${r.key}`} className={label}>Partner {i + 1} name</label>
                <input id={`p-name-${r.key}`} className="field !py-2" required minLength={2} maxLength={60} value={r.name} onChange={(e) => update(r.key, { name: e.target.value })} />
              </div>
              <div>
                <label htmlFor={`p-email-${r.key}`} className={label}>Email (gets reports)</label>
                <input id={`p-email-${r.key}`} type="email" className="field !py-2" required value={r.email} onChange={(e) => update(r.key, { email: e.target.value })} />
              </div>
              <div>
                <label htmlFor={`p-phone-${r.key}`} className={label}>Phone (optional)</label>
                <input id={`p-phone-${r.key}`} className="field !py-2" maxLength={30} value={r.phone} onChange={(e) => update(r.key, { phone: e.target.value })} />
              </div>
              <div>
                <label htmlFor={`p-share-${r.key}`} className={label}>Share %</label>
                <input
                  id={`p-share-${r.key}`}
                  inputMode="decimal"
                  className="field !py-2 font-medium"
                  disabled={!r.active}
                  value={r.active ? r.share : "0"}
                  onChange={(e) => update(r.key, { share: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor={`p-join-${r.key}`} className={label}>Partner since</label>
                <input id={`p-join-${r.key}`} type="date" className="field !py-2" required value={r.joinedOn} onChange={(e) => update(r.key, { joinedOn: e.target.value })} />
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" className="h-4 w-4 accent-[#7a1f33]" checked={r.active} onChange={(e) => update(r.key, { active: e.target.checked })} />
                Active partner
              </label>
              {!r.active && <span className="text-ink-soft">Inactive partners keep their history but get no new profit share or emails.</span>}
              {!r.id && rows.length > 1 && (
                <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} className="text-wine hover:underline">
                  Remove
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${totalOk ? "bg-emerald-100 text-emerald-900" : "bg-wine/10 text-wine"}`}>
          Total: {(total / 100).toFixed(2).replace(/\.00$/, "")}% {totalOk ? "✓" : "(must be 100%)"}
        </span>
        <button type="button" onClick={splitEqually} className="btn-outline !px-3 !py-1.5 !text-[10px]">
          Split equally
        </button>
        {rows.length < 10 && (
          <button type="button" onClick={() => setRows((rs) => [...rs, blank(0)])} className="btn-outline !px-3 !py-1.5 !text-[10px]">
            + Add partner
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-parchment pt-4">
        <button type="submit" disabled={busy} className="btn-dark !px-5 !py-2 !text-[10px] disabled:opacity-50">
          {busy ? "Saving…" : "Save partners"}
        </button>
        {status && (
          <p role="status" className={`text-xs ${statusClass(status.kind)}`}>
            {status.text}
          </p>
        )}
      </div>
      <p className="text-[11px] text-ink-soft">
        Changing shares affects profit from now on. Months whose report was already sent keep the shares they were sent with.
      </p>
    </form>
  );
}
