// Pakistani couriers and their public tracking pages (client-safe).
// Checked 2026-12-23: `deep` = the link opens that parcel's page directly;
// otherwise the customer types the number on the courier's page (the order
// page shows it with a Copy button). Trax now runs as Sonic; Call Courier
// tracking moved to PostEx.

export type Courier = {
  name: string;
  deep: boolean;
  /** Other ways staff may type the name, lower-case letters only. */
  aliases: string[];
  url: (trackingNumber: string) => string;
};

const enc = encodeURIComponent;

export const COURIERS: Courier[] = [
  { name: "TCS", deep: true, aliases: ["tcs", "tcsexpress"], url: (n) => `https://www.tcsexpress.com/track/${enc(n)}` },
  { name: "Leopards", deep: false, aliases: ["leopards", "leopard", "lcs", "leopardscourier"], url: () => "https://pk.leopardscourier.com/tracking" },
  { name: "PostEx", deep: false, aliases: ["postex"], url: () => "https://postex.pk/tracking" },
  { name: "Trax (Sonic)", deep: true, aliases: ["trax", "sonic", "traxsonic"], url: (n) => `https://sonic.pk/tracking?tracking_number=${enc(n)}` },
  { name: "M&P", deep: true, aliases: ["mp", "mnp", "mandp", "mulphilog", "mullerphipps", "mullerandphipps"], url: (n) => `https://www.mulphilog.com/tracking/${enc(n)}` },
  { name: "BlueEx", deep: false, aliases: ["blueex", "bluex"], url: () => "https://www.blue-ex.com/" },
  { name: "Pakistan Post", deep: true, aliases: ["pakistanpost", "pakpost", "postoffice"], url: (n) => `https://ep.gov.pk/emtts/EPTrack_Live.aspx?ArticleIDz=${enc(n)}` },
  { name: "Call Courier", deep: false, aliases: ["callcourier"], url: () => "https://postex.pk/tracking" },
];

/** The courier picked in the admin, matched loosely ("tcs", "Trax", "M & P"). */
export function findCourier(name: string | null | undefined): Courier | null {
  const key = (name ?? "").toLowerCase().replace(/[^a-z]/g, "");
  if (!key) return null;
  return COURIERS.find((c) => c.aliases.includes(key)) ?? null;
}

/** Where the customer can follow the parcel, or null for an unknown courier. */
export function courierTrackingUrl(name: string | null | undefined, trackingNumber: string | null | undefined): string | null {
  const courier = findCourier(name);
  if (!courier) return null;
  return courier.url(trackingNumber?.trim() ?? "");
}
