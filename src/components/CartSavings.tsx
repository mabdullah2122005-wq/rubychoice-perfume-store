"use client";

import { useEffect, useState } from "react";
import { bestAuto, nextOffer, type AutoApplied, type AutoRule } from "@/lib/auto-discount-rules";
import { formatPrice } from "@/lib/format";

// Automatic discounts in the cart: the saving that already applies and a
// nudge towards the next offer. Display only; checkout prices it again on
// the server.

let rulesPromise: Promise<AutoRule[]> | null = null;

function loadRules(): Promise<AutoRule[]> {
  rulesPromise ??= fetch("/api/discounts")
    .then((r) => (r.ok ? r.json() : { rules: [] }))
    .then((d) => (Array.isArray(d?.rules) ? (d.rules as AutoRule[]) : []))
    .catch(() => {
      rulesPromise = null; // try again next time
      return [];
    });
  return rulesPromise;
}

export function useCartSavings(subtotalCents: number, quantity: number): { best: AutoApplied | null; hint: string | null } {
  const [rules, setRules] = useState<AutoRule[]>([]);
  useEffect(() => {
    let alive = true;
    loadRules().then((r) => alive && setRules(r));
    return () => {
      alive = false;
    };
  }, []);
  return { best: bestAuto(rules, subtotalCents, quantity), hint: nextOffer(rules, subtotalCents, quantity) };
}

export function SavingsLine({ best }: { best: AutoApplied | null }) {
  if (!best) return null;
  return (
    <div className="flex justify-between gap-3 text-sm text-gold-dark">
      <span>{best.rule.name}</span>
      <span className="shrink-0 font-medium">−{formatPrice(best.cents)}</span>
    </div>
  );
}

export function OfferHint({ hint }: { hint: string | null }) {
  if (!hint) return null;
  return (
    <p className="rounded-md border border-gold/25 bg-gold/5 px-3 py-2 text-xs text-ink" role="status">
      <span className="mr-1.5 font-medium uppercase tracking-wider text-gold-dark">Offer</span>
      {hint}
    </p>
  );
}
