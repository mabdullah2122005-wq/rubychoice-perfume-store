import { db } from "./db";
import { formatPrice } from "./format";
import { checkCoupon, type AppliedCoupon } from "./coupons";
import { bestAuto, type AutoApplied, type AutoRule } from "./auto-discount-rules";

// Server-side discount pricing: the best automatic discount plus an optional
// coupon. Used by checkout (which charges) and the coupon preview (which
// shows the same numbers first). Never trusts amounts from the client.

/** Automatic discounts that are switched on and inside their dates right now. */
export async function getActiveAutoDiscounts(): Promise<AutoRule[]> {
  const now = new Date();
  return db.automaticDiscount.findMany({
    where: {
      active: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      ],
    },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, kind: true, value: true, minQuantity: true, minSubtotalCents: true, combinesWithCoupons: true },
  });
}

export type PricedDiscounts = {
  auto: AutoApplied | null;
  coupon: AppliedCoupon | null;
  /** Coupon share of the discount (may be capped so the total never goes below zero). */
  couponCents: number;
  /** auto + coupon: what comes off the subtotal. */
  discountCents: number;
  /** Set when a code was given but isn't used: invalid, or beaten by the automatic discount. */
  couponError: string | null;
  /** True when the code is valid but the automatic discount is better and they don't combine. */
  couponBeaten: boolean;
};

export async function priceDiscounts(opts: {
  subtotalCents: number;
  quantity: number;
  couponCode?: string | null;
}): Promise<PricedDiscounts> {
  const { subtotalCents, quantity } = opts;
  let auto = bestAuto(await getActiveAutoDiscounts(), subtotalCents, quantity);
  let coupon: AppliedCoupon | null = null;
  let couponError: string | null = null;
  let couponBeaten = false;

  if (opts.couponCode) {
    const check = await checkCoupon(opts.couponCode, subtotalCents);
    if (check.ok) coupon = check.coupon;
    else couponError = check.reason;
  }

  // One or the other unless the automatic discount allows codes on top:
  // the shopper always gets whichever saves them more.
  if (auto && coupon && !auto.rule.combinesWithCoupons) {
    if (coupon.discountCents > auto.cents) {
      auto = null;
    } else {
      couponError = `Your ${auto.rule.name} already saves ${formatPrice(auto.cents)}, more than this code. Codes can't be added on top of it.`;
      couponBeaten = true;
      coupon = null;
    }
  }

  const autoCents = auto?.cents ?? 0;
  const couponCents = coupon ? Math.min(coupon.discountCents, subtotalCents - autoCents) : 0;
  return { auto, coupon, couponCents, discountCents: autoCents + couponCents, couponError, couponBeaten };
}
