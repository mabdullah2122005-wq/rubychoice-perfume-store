"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type TimelineEvent = { id: string; kind: string; message: string; actor: string; at: string };

const DOT: Record<string, string> = {
  CREATED: "bg-ink",
  STATUS: "bg-gold",
  PAYMENT: "bg-emerald-700",
  NOTE: "bg-champagne ring-1 ring-ink/20",
  TAGS: "bg-parchment ring-1 ring-ink/20",
  EMAIL: "bg-sky-600",
  WHATSAPP: "bg-emerald-500",
};

/** Order history + internal comments (staff only, never shown to customers). */
export default function OrderTimeline({ orderId, events }: { orderId: string; events: TimelineEvent[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function post(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data?.error || "Could not save.");
        return;
      }
      setText("");
      router.refresh();
    } catch {
      setError("Network error. Nothing was saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <form onSubmit={post} className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <label htmlFor="tl-comment" className="sr-only">
          Add a comment
        </label>
        <textarea
          id="tl-comment"
          rows={2}
          maxLength={1000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a comment for the team (customer doesn't see it)"
          className="field min-h-[44px] flex-1 !py-2 text-sm"
        />
        <button type="submit" disabled={busy || !text.trim()} className="btn-dark shrink-0 !px-4 !py-2.5 !text-[10px] disabled:opacity-50">
          {busy ? "Saving…" : "Post"}
        </button>
      </form>
      {error && <p role="alert" className="mt-1 text-xs text-wine">{error}</p>}

      <ol className="mt-5 space-y-0">
        {events.map((ev, i) => (
          <li key={ev.id} className="relative flex gap-3 pb-4 last:pb-0">
            {i < events.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-parchment" aria-hidden="true" />}
            <span className={`relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ${DOT[ev.kind] ?? "bg-parchment"}`} aria-hidden="true" />
            <div className="min-w-0 text-sm">
              <p className={ev.kind === "NOTE" ? "whitespace-pre-line rounded-md bg-cream px-3 py-2" : ""}>{ev.message}</p>
              <p className="mt-0.5 text-[11px] text-ink-soft">
                {ev.at}
                {ev.actor ? ` · ${ev.actor}` : ""}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
