import { formatPrice } from "./format";

// Automatic discounts ("Buy 2, save 10%", "Rs 500 off over Rs 5,000"): the
// pure maths, shared by the cart (to show savings and "add 1 more" hints) and
// the server (src/lib/pricing.ts, which is what actually charges). Safe to
// import in client components.

export type AutoRule = {
  id: string;
  name: string;
  kind: string; // PERCENT | FIXED
  value: number; // percent, or paisa off
  minQuantity: number;
  minSubtotalCents: number;
  combinesWithCoupons: boolean;
};

export type AutoApplied = { rule: AutoRule; cents: number };

export function ruleCents(rule: AutoRule, subtotalCents: number): number {
  const raw = rule.kind === "PERCENT" ? Math.floor((subtotalCents * rule.value) / 100) : rule.value;
  return Math.max(0, Math.min(raw, subtotalCents));
}

export function qualifies(rule: AutoRule, subtotalCents: number, quantity: number): boolean {
  return quantity > 0 && quantity >= rule.minQuantity && subtotalCents >= rule.minSubtotalCents;
}

/** The single best automatic discount the cart qualifies for (they never stack with each other). */
export function bestAuto(rules: AutoRule[], subtotalCents: number, quantity: number): AutoApplied | null {
  let best: AutoApplied | null = null;
  for (const rule of rules) {
    if (!qualifies(rule, subtotalCents, quantity)) continue;
    const cents = ruleCents(rule, subtotalCents);
    if (cents > 0 && (!best || cents > best.cents)) best = { rule, cents };
  }
  return best;
}

/** The closest offer that would beat what the cart already gets, as a nudge. */
export function nextOffer(rules: AutoRule[], subtotalCents: number, quantity: number): string | null {
  if (quantity === 0) return null;
  const current = bestAuto(rules, subtotalCents, quantity)?.cents ?? 0;
  const unitPrice = subtotalCents / quantity;
  let pick: { rule: AutoRule; needQty: number; needCents: number; effort: number } | null = null;
  for (const rule of rules) {
    if (qualifies(rule, subtotalCents, quantity)) continue;
    const needQty = Math.max(0, rule.minQuantity - quantity);
    const needCents = Math.max(0, rule.minSubtotalCents - subtotalCents);
    // Rough "how much more to spend" so item- and amount-based offers compare.
    const effort = Math.max(needQty * unitPrice, needCents);
    const projected = ruleCents(rule, Math.max(subtotalCents + needQty * unitPrice, rule.minSubtotalCents));
    if (projected <= current) continue;
    if (!pick || effort < pick.effort) pick = { rule, needQty, needCents, effort };
  }
  if (!pick) return null;
  const { rule, needQty, needCents } = pick;
  if (needQty > 0 && needCents > 0) {
    return `Add ${needQty} more item${needQty === 1 ? "" : "s"} and spend ${formatPrice(needCents)} more to get ${rule.name}.`;
  }
  if (needQty > 0) return `Add ${needQty} more item${needQty === 1 ? "" : "s"} to get ${rule.name}.`;
  return `Spend ${formatPrice(needCents)} more to get ${rule.name}.`;
}

/** Short "10% off" / "Rs 500 off" for admin lists. */
export function ruleValueLabel(rule: Pick<AutoRule, "kind" | "value">): string {
  return rule.kind === "PERCENT" ? `${rule.value}% off` : `${formatPrice(rule.value)} off`;
}
