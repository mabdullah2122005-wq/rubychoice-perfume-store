"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Inline stock adjuster for the inventory table (PATCH /api/admin/products/[id]). */
export default function StockEditor({ productId, stock }: { productId: string; stock: number }) {
  const router = useRouter();
  const [value, setValue] = useState(String(stock));
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const parsed = Number(value);
  const valid = value.trim() !== "" && Number.isInteger(parsed) && parsed >= 0 && parsed <= 1_000_000;
  const dirty = valid && parsed !== stock;

  async function save(next: number) {
    setState("saving");
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: next }),
      });
      if (!res.ok) throw new Error();
      setValue(String(next));
      setState("saved");
      router.refresh();
    } catch {
      setState("error");
    }
  }

  const bump = (d: number) => setValue(String(Math.max(0, (valid ? parsed : stock) + d)));

  return (
    <form
      className="flex items-center justify-end gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (dirty) save(parsed);
      }}
    >
      <button type="button" onClick={() => bump(-1)} className="h-8 w-7 rounded border border-parchment text-ink-soft hover:border-ink/40" aria-label="One less">
        −
      </button>
      <input
        value={value}
        onChange={(e) => {
          setValue(e.target.value.replace(/[^\d]/g, ""));
          setState("idle");
        }}
        inputMode="numeric"
        aria-label="Stock"
        className={`h-8 w-16 rounded border bg-surface px-2 text-center text-sm tabular-nums outline-none focus:border-gold ${
          state === "error" ? "border-wine" : "border-parchment"
        }`}
      />
      <button type="button" onClick={() => bump(1)} className="h-8 w-7 rounded border border-parchment text-ink-soft hover:border-ink/40" aria-label="One more">
        +
      </button>
      <button
        type="submit"
        disabled={!dirty || state === "saving"}
        className="h-8 w-14 rounded bg-ink text-[11px] uppercase tracking-wider text-cream transition disabled:bg-transparent disabled:text-ink-soft/70"
      >
        {state === "saving" ? "…" : state === "saved" && !dirty ? "Saved" : state === "error" ? "Retry" : "Save"}
      </button>
    </form>
  );
}
