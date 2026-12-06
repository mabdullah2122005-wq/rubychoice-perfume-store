// Shop events for the ad/analytics pixels (Meta, GA4, TikTok). Every call is
// a no-op when a pixel isn't loaded (no ID set in admin → Marketing, or a
// blocker), so callers never need to check. Client-side only.

type Fn = (...args: unknown[]) => void;
type PixelWindow = Window & { fbq?: Fn; gtag?: Fn; ttq?: { track?: Fn; page?: Fn } };

export type TrackItem = { id: string; name: string; priceCents: number; quantity: number };
export type ShopEvent = "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase";

const GA4_NAME: Record<ShopEvent, string> = {
  ViewContent: "view_item",
  AddToCart: "add_to_cart",
  InitiateCheckout: "begin_checkout",
  Purchase: "purchase",
};
const TIKTOK_NAME: Record<ShopEvent, string> = {
  ViewContent: "ViewContent",
  AddToCart: "AddToCart",
  InitiateCheckout: "InitiateCheckout",
  Purchase: "CompletePayment",
};

const rupees = (cents: number) => Math.round(cents) / 100;

export function trackShopEvent(event: ShopEvent, data: { items: TrackItem[]; valueCents: number; orderId?: string }) {
  if (typeof window === "undefined") return;
  const w = window as PixelWindow;
  const value = rupees(data.valueCents);
  const currency = "PKR";
  // Same id on every platform lets them de-duplicate a purchase.
  const eventId = data.orderId ? `order-${data.orderId}` : undefined;
  try {
    w.fbq?.(
      "track",
      event,
      {
        value,
        currency,
        content_type: "product",
        content_ids: data.items.map((i) => i.id),
        contents: data.items.map((i) => ({ id: i.id, quantity: i.quantity, item_price: rupees(i.priceCents) })),
        num_items: data.items.reduce((s, i) => s + i.quantity, 0),
      },
      eventId ? { eventID: eventId } : {}
    );
  } catch {}
  try {
    w.gtag?.("event", GA4_NAME[event], {
      value,
      currency,
      ...(data.orderId ? { transaction_id: data.orderId } : {}),
      items: data.items.map((i) => ({ item_id: i.id, item_name: i.name, price: rupees(i.priceCents), quantity: i.quantity })),
    });
  } catch {}
  try {
    w.ttq?.track?.(
      TIKTOK_NAME[event],
      {
        value,
        currency,
        content_type: "product",
        contents: data.items.map((i) => ({ content_id: i.id, content_name: i.name, quantity: i.quantity, price: rupees(i.priceCents) })),
      },
      eventId ? { event_id: eventId } : {}
    );
  } catch {}
}

/** Single-page navigations: GA4 tracks these itself; Meta and TikTok need a nudge. */
export function trackPageView() {
  if (typeof window === "undefined") return;
  const w = window as PixelWindow;
  try {
    w.fbq?.("track", "PageView");
  } catch {}
  try {
    w.ttq?.page?.();
  } catch {}
}

/** Purchase fires once per order, even if the thank-you page is reloaded. */
export function trackPurchaseOnce(orderId: string, data: { items: TrackItem[]; valueCents: number }) {
  const KEY = "rc-tracked-orders";
  try {
    const seen: string[] = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (seen.includes(orderId)) return;
    localStorage.setItem(KEY, JSON.stringify([...seen, orderId].slice(-20)));
  } catch {}
  trackShopEvent("Purchase", { ...data, orderId });
}
