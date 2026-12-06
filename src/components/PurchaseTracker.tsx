"use client";

import { useEffect } from "react";
import { trackPurchaseOnce, type TrackItem } from "@/lib/track";

/** Sends the Purchase event to the ad pixels once per order (thank-you page). */
export default function PurchaseTracker({ orderId, items, valueCents }: { orderId: string; items: TrackItem[]; valueCents: number }) {
  useEffect(() => {
    // Pixels load after the page is interactive; give them a moment.
    const t = setTimeout(() => trackPurchaseOnce(orderId, { items, valueCents }), 1200);
    return () => clearTimeout(t);
  }, [orderId, items, valueCents]);
  return null;
}
