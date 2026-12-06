// Order attribution: where a shopper came from. AttributionCapture (client)
// stores the raw UTM tags / ad click ids / referrer of the last non-direct
// visit; checkout saves them on the Order; this turns them into a readable
// sales channel for Analytics and the order page. Safe in client and server.

export type AttributionFields = {
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  referrer?: string | null;
};

const PAID = /^(cpc|ppc|paid|paid[-_ ]?social|cpm|display|ads?|paidsocial)$/;

export function channelOf(o: AttributionFields): string {
  const s = (o.utmSource ?? "").trim().toLowerCase();
  const m = (o.utmMedium ?? "").trim().toLowerCase();
  const paid = PAID.test(m);
  if (s === "cart-reminder") return "Cart reminder";
  if (m === "email" || s === "newsletter" || s === "email") return "Email";
  if (/^(facebook|fb|meta|instagram|ig)(\.com)?$/.test(s)) {
    if (paid) return "Meta ads";
    return s.startsWith("i") ? "Instagram" : "Facebook";
  }
  if (/^google/.test(s)) return paid ? "Google ads" : "Google";
  if (/^tiktok/.test(s)) return paid ? "TikTok ads" : "TikTok";
  if (/^(whatsapp|wa)$/.test(s)) return "WhatsApp";
  if (s) return paid ? `Ads · ${s}` : s;

  const r = (o.referrer ?? "").trim().toLowerCase();
  if (!r) return "Direct";
  if (/(^|\.)(google|bing|yahoo|duckduckgo|yandex)\./.test(r)) return "Search (free)";
  if (/(^|\.)(facebook|fb|instagram|l\.instagram|lm\.facebook)\.(com|me)/.test(r)) return "Social (free)";
  if (/tiktok\.com/.test(r)) return "TikTok";
  if (/whatsapp|wa\.me/.test(r)) return "WhatsApp";
  return `Referral · ${r.replace(/^www\./, "")}`;
}
