"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Confirm → DELETE `url` → refresh the page. */
export default function DeleteButton({ url, confirmText, label = "Delete" }: { url: string; confirmText: string; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleDelete() {
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(url, { method: "DELETE" });
      if (res.ok) router.refresh();
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={busy}
      className="text-xs uppercase tracking-wider text-wine hover:underline disabled:opacity-50"
    >
      {busy ? "…" : failed ? "Retry" : label}
    </button>
  );
}
