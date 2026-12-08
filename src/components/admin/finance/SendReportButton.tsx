"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { callApi } from "./client-utils";

/** Emails a finished month's report to the partners now (with the latest numbers). */
export default function SendReportButton({ month, label, sent }: { month: string; label: string; sent: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function send() {
    const q = sent
      ? `Send the ${label} report again with the latest numbers? It replaces the saved copy.`
      : `Email the ${label} report to all partners now?`;
    if (!window.confirm(q)) return;
    setBusy(true);
    setMsg(null);
    const res = await callApi("/api/admin/finance/reports", "POST", { month });
    setBusy(false);
    if (!res.ok) setMsg(res.error);
    else {
      const to = (res.data.to as string[]) ?? [];
      setMsg(to.length ? `Sent to ${to.length} partner${to.length === 1 ? "" : "s"}.` : "Saved. No partner has monthly reports turned on.");
      router.refresh();
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={send} disabled={busy} className="btn-outline !px-4 !py-2 !text-[10px] disabled:opacity-50">
        {busy ? "Sending…" : sent ? "Re-send to partners" : "Email to partners now"}
      </button>
      {msg && (
        <span role="status" className="text-xs text-ink-soft">
          {msg}
        </span>
      )}
    </span>
  );
}
