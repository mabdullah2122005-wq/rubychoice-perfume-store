"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type WaMessageView = {
  id: string;
  direction: string;
  kind: string;
  body: string;
  status: string;
  error: string;
  at: string;
};

const KIND: Record<string, string> = {
  CONFIRM: "Confirm request",
  REMINDER: "Reminder",
  SHIPPED: "Tracking",
  REPLY: "Reply",
  INBOUND: "Customer",
};

const TICKS: Record<string, { label: string; className: string }> = {
  SENT: { label: "✓ Sent", className: "text-ink-soft" },
  DELIVERED: { label: "✓✓ Delivered", className: "text-ink-soft" },
  READ: { label: "✓✓ Read", className: "text-sky-700" },
  FAILED: { label: "Not delivered", className: "text-wine" },
  RECEIVED: { label: "", className: "" },
};

// Admin order page → WhatsApp: every message to/from the customer with
// Meta's ticks, buttons to send again through the API, and one-tap links
// that open the staff member's own WhatsApp with the text ready.
export default function WhatsAppPanel({
  orderId,
  configured,
  messages,
  canRequestConfirm,
  canSendTracking,
  manualConfirmHref,
  manualShippedHref,
  chatHref,
}: {
  orderId: string;
  configured: boolean;
  messages: WaMessageView[];
  canRequestConfirm: boolean;
  canSendTracking: boolean;
  manualConfirmHref: string | null;
  manualShippedHref: string | null;
  chatHref: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function send(action: "confirm-request" | "shipped") {
    setBusy(action);
    setNote(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/whatsapp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      setNote(res.ok ? { ok: true, text: "Sent." } : { ok: false, text: data.error ?? "Could not send." });
      router.refresh();
    } catch {
      setNote({ ok: false, text: "Network error." });
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-3 text-sm">
      {!configured && (
        <p className="rounded-md bg-cream px-3 py-2 text-xs leading-relaxed text-ink-soft">
          Automatic WhatsApp messages are off until the WhatsApp Business API is connected (docs/WHATSAPP_SETUP.md). Until then,
          use the buttons below: they open your WhatsApp with the message ready to send.
        </p>
      )}

      {messages.length > 0 && (
        <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {messages.map((m) => {
            const tick = TICKS[m.status] ?? TICKS.SENT;
            const incoming = m.direction === "IN";
            return (
              <li key={m.id} className={`rounded-lg px-3 py-2 ${incoming ? "mr-6 bg-cream" : m.status === "FAILED" ? "ml-6 bg-wine/[0.06]" : "ml-6 bg-emerald-50"}`}>
                <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-wide text-ink-soft">
                  <span>{KIND[m.kind] ?? m.kind}</span>
                  <span>{m.at}</span>
                </div>
                <p className="mt-0.5 whitespace-pre-line break-words text-[13px]">{m.body}</p>
                {!incoming && (
                  <p className={`mt-0.5 text-[11px] ${tick.className}`}>
                    {tick.label}
                    {m.error ? ` · ${m.error}` : ""}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        {configured && canRequestConfirm && (
          <button type="button" disabled={Boolean(busy)} onClick={() => send("confirm-request")} className="btn-dark !px-3 !py-1.5 !text-[10px]">
            {busy === "confirm-request" ? "Sending…" : messages.some((m) => m.kind === "CONFIRM") ? "Ask to confirm again" : "Ask to confirm"}
          </button>
        )}
        {configured && canSendTracking && (
          <button type="button" disabled={Boolean(busy)} onClick={() => send("shipped")} className="btn-dark !px-3 !py-1.5 !text-[10px]">
            {busy === "shipped" ? "Sending…" : "Send tracking again"}
          </button>
        )}
        {manualConfirmHref && (
          <a href={manualConfirmHref} target="_blank" rel="noopener noreferrer" className="btn-outline !px-3 !py-1.5 !text-[10px]">
            Confirm from my WhatsApp
          </a>
        )}
        {manualShippedHref && (
          <a href={manualShippedHref} target="_blank" rel="noopener noreferrer" className="btn-outline !px-3 !py-1.5 !text-[10px]">
            Send tracking from my WhatsApp
          </a>
        )}
        {chatHref && (
          <a href={chatHref} target="_blank" rel="noopener noreferrer" className="self-center text-xs text-emerald-800 hover:underline">
            Open chat ↗
          </a>
        )}
      </div>
      {note && <p className={`text-xs ${note.ok ? "text-emerald-800" : "text-wine"}`}>{note.text}</p>}
    </div>
  );
}
