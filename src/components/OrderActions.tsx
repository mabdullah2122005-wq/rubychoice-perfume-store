"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** "Confirm order" / "Cancel order" on the customer's private order page. */
export function OrderResponse({ token, canConfirm }: { token: string; canConfirm: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"" | "confirm" | "cancel">("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");

  async function respond(action: "confirm" | "cancel") {
    setBusy(action);
    setError("");
    try {
      const res = await fetch("/api/orders/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error ?? "Something went wrong. Please WhatsApp us.");
      else router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy("");
      setAsking(false);
    }
  }

  if (asking) {
    return (
      <div className="mt-4">
        <p className="text-sm font-medium">Cancel this order?</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={Boolean(busy)} onClick={() => respond("cancel")} className="btn-outline !border-wine !text-wine">
            {busy === "cancel" ? "Cancelling…" : "Yes, cancel it"}
          </button>
          <button type="button" disabled={Boolean(busy)} onClick={() => setAsking(false)} className="btn-primary">
            No, keep my order
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-wine">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        {canConfirm && (
          <button type="button" disabled={Boolean(busy)} onClick={() => respond("confirm")} className="btn-primary">
            {busy === "confirm" ? "Confirming…" : "Confirm my order"}
          </button>
        )}
        <button type="button" disabled={Boolean(busy)} onClick={() => setAsking(true)} className="btn-outline">
          Cancel order
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-wine">{error}</p>}
    </div>
  );
}

/** Tracking number with a Copy button (for couriers whose page needs it typed). */
export function CopyNumber({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono text-lg tracking-wide">{value}</span>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            setCopied(false);
          }
        }}
        className="rounded-full border border-parchment px-2.5 py-0.5 text-xs text-ink-soft hover:border-ink hover:text-ink"
      >
        {copied ? "Copied ✓" : "Copy"}
      </button>
    </span>
  );
}
