"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFollow } from "./useFollow";

type Pixels = { metaPixelId: string; ga4Id: string; tiktokPixelId: string };

const FIELDS: { key: keyof Pixels; label: string; placeholder: string; help: string }[] = [
  {
    key: "metaPixelId",
    label: "Meta Pixel ID (Facebook & Instagram)",
    placeholder: "123456789012345",
    help: "Meta Events Manager → Data sources → your pixel → the number under its name.",
  },
  {
    key: "ga4Id",
    label: "Google Analytics 4 measurement ID",
    placeholder: "G-XXXXXXXXXX",
    help: "Google Analytics → Admin → Data streams → Web → Measurement ID.",
  },
  {
    key: "tiktokPixelId",
    label: "TikTok Pixel ID",
    placeholder: "C1A2B3C4D5E6F7G8H9I0",
    help: "TikTok Ads Manager → Tools → Events → Web events → your pixel's ID.",
  },
];

export default function PixelSettingsForm({ initial }: { initial: Pixels }) {
  const [values, setValues] = useFollow<Pixels>(initial);
  const [saved, setSaved] = useFollow<Pixels>(initial);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const router = useRouter();

  const dirty = FIELDS.some((f) => values[f.key].trim() !== saved[f.key]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/marketing/pixels", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const first = data?.fields ? Object.values(data.fields as Record<string, string[]>)[0]?.[0] : null;
        setStatus({ kind: "error", text: first || data?.error || "Could not save." });
        return;
      }
      setValues(data.pixels);
      setSaved(data.pixels);
      setStatus({ kind: "ok", text: "Saved. Tracking starts on the next page a visitor opens." });
      router.refresh();
    } catch {
      setStatus({ kind: "error", text: "Network error. Nothing was saved." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="text-sm">
      <div className="grid gap-4 md:grid-cols-3">
        {FIELDS.map((f) => {
          const on = saved[f.key] !== "";
          return (
            <div key={f.key} className="min-w-0">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label htmlFor={`px-${f.key}`} className="text-xs text-ink-soft">
                  {f.label}
                </label>
                <span className={`shrink-0 text-[10px] font-medium uppercase tracking-wider ${on ? "text-emerald-800" : "text-ink-soft"}`}>
                  {on ? "● On" : "Off"}
                </span>
              </div>
              <input
                id={`px-${f.key}`}
                className="field !py-2 font-mono text-[13px]"
                value={values[f.key]}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                placeholder={f.placeholder}
                autoComplete="off"
                spellCheck={false}
                maxLength={30}
              />
              <p className="mt-1 text-[11px] leading-snug text-ink-soft">{f.help}</p>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!dirty || busy} className="btn-dark !px-4 !py-2 !text-[10px] disabled:opacity-50">
          {busy ? "Saving…" : "Save tracking IDs"}
        </button>
        <p className="text-xs text-ink-soft">Leave a box empty to switch that one off.</p>
      </div>
      {status && (
        <p role="status" className={`mt-2 text-xs ${status.kind === "ok" ? "text-emerald-800" : "text-wine"}`}>
          {status.text}
        </p>
      )}
    </form>
  );
}
