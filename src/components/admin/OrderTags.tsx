"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/admin/AdminLink";
import { useFollow } from "./useFollow";

const SUGGESTED = ["vip", "gift", "exchange", "return", "fake order", "call again"];

/** Add/remove tags on an order; each tag links to the filtered orders list. */
export default function OrderTags({ orderId, initial }: { orderId: string; initial: string[] }) {
  const router = useRouter();
  const [tags, setTags] = useFollow(initial);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(next: string[]) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/tags`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tags: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const first = data?.fields ? Object.values(data.fields as Record<string, string[]>)[0]?.[0] : null;
        setError(first || data?.error || "Could not save.");
        return;
      }
      setTags(data.tags);
      setDraft("");
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  const add = (t: string) => {
    const tag = t.trim().toLowerCase().replace(/\s+/g, " ");
    if (!tag || tags.includes(tag)) return setDraft("");
    save([...tags, tag]);
  };

  return (
    <div className="text-sm">
      {tags.length > 0 ? (
        <ul className="mb-3 flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <li key={t} className="flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-xs">
              <Link href={`/admin/orders?status=all&tag=${encodeURIComponent(t)}`} className="hover:underline">
                {t}
              </Link>
              <button
                type="button"
                disabled={busy}
                onClick={() => save(tags.filter((x) => x !== t))}
                className="ml-0.5 text-ink-soft hover:text-wine"
                aria-label={`Remove tag ${t}`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-xs text-ink-soft">No tags yet.</p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add(draft);
        }}
        className="flex gap-2"
      >
        <label htmlFor="tag-input" className="sr-only">
          New tag
        </label>
        <input
          id="tag-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={30}
          placeholder="Add a tag"
          list="tag-suggestions"
          className="field min-w-0 flex-1 !py-1.5 text-sm"
        />
        <datalist id="tag-suggestions">
          {SUGGESTED.filter((s) => !tags.includes(s)).map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <button type="submit" disabled={busy || !draft.trim() || tags.length >= 12} className="btn-outline shrink-0 !px-3 !py-1.5 !text-[10px] disabled:opacity-50">
          Add
        </button>
      </form>
      {error && <p role="alert" className="mt-1 text-xs text-wine">{error}</p>}
    </div>
  );
}
