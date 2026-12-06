"use client";

import { useEffect } from "react";

// Remembers where a shopper came from (campaign link utm tags, Google/Meta/
// TikTok ad click ids, or the referring site) for 30 days; the last
// non-direct visit wins. Checkout sends it with the order so Analytics can
// show sales by channel. Nothing personal is stored, and it never leaves
// the browser except with an order.

const KEY = "rc-attribution";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type Attribution = {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  referrer?: string;
  landing?: string;
};

export function readAttribution(): Attribution | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return undefined;
    const { at, ...a } = JSON.parse(raw) as Attribution & { at?: number };
    if (!at || Date.now() - at > TTL_MS) return undefined;
    return a;
  } catch {
    return undefined;
  }
}

export default function AttributionCapture() {
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const p = url.searchParams;
      let ref = "";
      try {
        ref = document.referrer ? new URL(document.referrer).hostname : "";
      } catch {}
      const external = Boolean(ref) && ref !== url.hostname;
      const tag = (k: string, max = 150) => p.get(`utm_${k}`)?.trim().slice(0, max) || undefined;

      let a: Attribution | null = null;
      if (p.get("utm_source") || p.get("utm_medium") || p.get("utm_campaign")) {
        a = { source: tag("source", 100), medium: tag("medium", 100), campaign: tag("campaign"), content: tag("content") };
      } else if (p.get("gclid") || p.get("gbraid") || p.get("wbraid")) {
        a = { source: "google", medium: "cpc" };
      } else if (p.get("ttclid")) {
        a = { source: "tiktok", medium: "cpc" };
      } else if (p.get("fbclid")) {
        a = { source: ref.includes("instagram") ? "instagram" : "facebook", medium: "social" };
      } else if (external) {
        a = {};
      }
      if (!a) return; // direct visit or a page inside the shop: keep the earlier source

      // Path only (no query); recovery links carry a private token.
      const landing = url.pathname.startsWith("/checkout/recover") ? "/checkout/recover" : url.pathname;
      const value = { ...a, referrer: external ? ref.slice(0, 200) : undefined, landing: landing.slice(0, 300), at: Date.now() };
      localStorage.setItem(KEY, JSON.stringify(value));
    } catch {
      // storage blocked: attribution is best-effort
    }
  }, []);
  return null;
}
