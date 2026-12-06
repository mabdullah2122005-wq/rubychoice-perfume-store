"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** WhatsApp / email reminder buttons for one abandoned checkout. */
export default function ReminderActions({
  draftId,
  whatsappHref,
  canEmail,
  emailReason,
}: {
  draftId: string;
  whatsappHref: string | null;
  canEmail: boolean;
  /** Why email is unavailable (shown as a tooltip). */
  emailReason?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function mark(channel: "whatsapp" | "email") {
    setError(null);
    if (channel === "email" && !window.confirm("Send the cart reminder email now? Each shopper gets one.")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/checkouts/${draftId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel }),
        keepalive: true,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data?.error || "Could not send.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-3 whitespace-nowrap">
        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => mark("whatsapp")}
            className="text-xs text-emerald-800 hover:underline"
          >
            WhatsApp
          </a>
        )}
        <button
          type="button"
          disabled={busy || !canEmail}
          title={!canEmail ? emailReason : undefined}
          onClick={() => mark("email")}
          className="text-xs uppercase tracking-wider text-gold-dark hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
        >
          {busy ? "…" : "Email"}
        </button>
      </div>
      {error && <p role="alert" className="text-[11px] text-wine">{error}</p>}
    </div>
  );
}
