"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { site } from "@/lib/site";
import { COURIERS, findCourier } from "@/lib/couriers";

const LABELS: Record<string, string> = {
  PENDING: "Pending (waiting for confirmation)",
  CONFIRMED: "Confirmed",
  PAID: "Paid",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

// Status control on the admin order page. Shipping asks for the courier and
// tracking number; saving tells the customer by email (and WhatsApp when it's
// set up). A shipped order's tracking number can be changed later — the
// customer is told again.
export default function OrderManager({
  orderId,
  status,
  courierName,
  trackingNumber,
}: {
  orderId: string;
  status: string;
  courierName: string | null;
  trackingNumber: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shipDraft, setShipDraft] = useState<null | { courier: string; other: string; tracking: string }>(null);

  async function patch(payload: Record<string, string>) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setShipDraft(null);
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not save. Please try again.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function openShip() {
    const known = findCourier(courierName);
    setShipDraft({
      courier: known ? known.name : courierName ? "Other" : "",
      other: known ? "" : courierName ?? "",
      tracking: trackingNumber ?? "",
    });
  }

  function onSelect(next: string) {
    if (next === status) return;
    if (next === "SHIPPED") return openShip();
    if (next === "CANCELLED" && !window.confirm("Cancel this order? Its pieces go back into stock and the customer gets an email.")) return;
    patch({ status: next });
  }

  const courier = shipDraft ? (shipDraft.courier === "Other" ? shipDraft.other.trim() : shipDraft.courier) : "";

  return (
    <div className="flex w-full flex-col items-stretch gap-2 sm:w-64">
      <select
        value={status}
        disabled={busy}
        onChange={(e) => onSelect(e.target.value)}
        className="cursor-pointer rounded-lg border border-parchment bg-surface px-2 py-1.5 text-sm text-ink outline-none focus:border-gold disabled:opacity-50"
        aria-label="Order status"
      >
        {site.orderStatuses.map((s) => (
          <option key={s} value={s}>
            {LABELS[s] ?? s}
          </option>
        ))}
      </select>

      {status === "SHIPPED" && !shipDraft && (
        <button type="button" onClick={openShip} className="text-left text-xs text-gold-dark hover:underline">
          {trackingNumber ? "Change courier / tracking number" : "Add tracking number"}
        </button>
      )}

      {shipDraft && (
        <form
          className="space-y-2 rounded-lg border border-gold/40 bg-gold/5 p-3 text-left"
          onSubmit={(e) => {
            e.preventDefault();
            patch({ status: "SHIPPED", courierName: courier, trackingNumber: shipDraft.tracking.trim() });
          }}
        >
          <p className="text-[10px] uppercase tracking-widest text-gold-dark">Shipment details</p>
          <label className="block text-xs text-ink-soft">
            Courier
            <select
              required
              className="field mt-1 !py-1.5 text-sm"
              value={shipDraft.courier}
              onChange={(e) => setShipDraft({ ...shipDraft, courier: e.target.value })}
            >
              <option value="" disabled>
                Choose…
              </option>
              {COURIERS.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
              <option value="Other">Other…</option>
            </select>
          </label>
          {shipDraft.courier === "Other" && (
            <input
              required
              className="field !py-1.5 text-sm"
              placeholder="Courier name"
              maxLength={60}
              value={shipDraft.other}
              onChange={(e) => setShipDraft({ ...shipDraft, other: e.target.value })}
            />
          )}
          <label className="block text-xs text-ink-soft">
            Tracking number
            <input
              className="field mt-1 !py-1.5 font-mono text-sm"
              placeholder="e.g. 123456789012"
              maxLength={80}
              value={shipDraft.tracking}
              onChange={(e) => setShipDraft({ ...shipDraft, tracking: e.target.value })}
            />
          </label>
          <p className="text-[11px] leading-snug text-ink-soft">
            {shipDraft.tracking.trim()
              ? "The customer gets an email with this number and a Track button (and WhatsApp when it's set up)."
              : "No number yet? Save now and add it later — the customer is told again when you do."}
          </p>
          <div className="flex gap-2">
            <button type="submit" disabled={busy || !courier} className="btn-primary flex-1 !px-3 !py-1.5 text-[11px]">
              {busy ? "Saving…" : status === "SHIPPED" ? "Save & tell customer" : "Ship & tell customer"}
            </button>
            <button type="button" onClick={() => setShipDraft(null)} className="btn-outline !px-3 !py-1.5 text-[11px]">
              Cancel
            </button>
          </div>
        </form>
      )}
      {error && (
        <p className="rounded-md border border-wine/40 bg-wine/5 px-2.5 py-1.5 text-xs text-wine" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
