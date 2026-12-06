"use client";

import { useMemo, useState } from "react";

// Campaign link builder: tags a store link with UTM parameters so every ad,
// influencer post or WhatsApp broadcast can be told apart in analytics.

const SOURCES = [
  { key: "facebook", label: "Facebook", medium: "paid_social" },
  { key: "instagram", label: "Instagram", medium: "paid_social" },
  { key: "tiktok", label: "TikTok", medium: "paid_social" },
  { key: "google", label: "Google", medium: "cpc" },
  { key: "youtube", label: "YouTube", medium: "video" },
  { key: "whatsapp", label: "WhatsApp", medium: "message" },
  { key: "influencer", label: "Influencer", medium: "influencer" },
  { key: "email", label: "Email", medium: "email" },
];

const slug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

export default function UtmBuilder({ siteUrl, pages }: { siteUrl: string; pages: { label: string; path: string }[] }) {
  const [path, setPath] = useState("/");
  const [source, setSource] = useState("instagram");
  const [paid, setPaid] = useState(true);
  const [campaign, setCampaign] = useState("");
  const [content, setContent] = useState("");
  const [copied, setCopied] = useState(false);

  const src = SOURCES.find((s) => s.key === source) ?? SOURCES[0];
  const medium = src.medium === "paid_social" ? (paid ? "paid_social" : "social") : src.medium;

  const link = useMemo(() => {
    let base: URL;
    try {
      base = new URL(path.startsWith("http") ? path : `${siteUrl}${path.startsWith("/") ? path : `/${path}`}`);
    } catch {
      return "";
    }
    base.searchParams.set("utm_source", src.key);
    base.searchParams.set("utm_medium", medium);
    if (campaign.trim()) base.searchParams.set("utm_campaign", slug(campaign));
    if (content.trim()) base.searchParams.set("utm_content", slug(content));
    return base.toString();
  }, [path, siteUrl, src.key, medium, campaign, content]);

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the field is selectable */
    }
  }

  return (
    <div className="space-y-4 text-sm">
      <div>
        <label className="mb-1.5 block text-xs text-ink-soft" htmlFor="utm-path">
          Page the ad opens
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            className="field !py-2 sm:max-w-[220px]"
            value={pages.some((p) => p.path === path) ? path : ""}
            onChange={(e) => e.target.value && setPath(e.target.value)}
            aria-label="Pick a page"
          >
            <option value="">Custom…</option>
            {pages.map((p) => (
              <option key={p.path} value={p.path}>
                {p.label}
              </option>
            ))}
          </select>
          <input id="utm-path" className="field !py-2" value={path} onChange={(e) => setPath(e.target.value)} placeholder="/product/satin-pyjama-set" />
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs text-ink-soft">Where you'll post it</p>
        <div className="flex flex-wrap gap-1.5">
          {SOURCES.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setSource(s.key)}
              aria-pressed={source === s.key}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                source === s.key ? "border-ink bg-ink text-cream" : "border-parchment text-ink-soft hover:border-ink/40"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        {src.medium === "paid_social" && (
          <label className="mt-2 flex items-center gap-2 text-xs text-ink-soft">
            <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="accent-[#7a1f33]" />
            Paid ad (untick for a normal post or story)
          </label>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs text-ink-soft" htmlFor="utm-campaign">
            Campaign name
          </label>
          <input id="utm-campaign" className="field !py-2" value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="eid sale 2026" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs text-ink-soft" htmlFor="utm-content">
            Ad / creative (optional)
          </label>
          <input id="utm-content" className="field !py-2" value={content} onChange={(e) => setContent(e.target.value)} placeholder="reel satin set" />
        </div>
      </div>

      <div className="rounded-md border border-parchment bg-cream/60 p-3">
        <p className="mb-1 text-xs text-ink-soft">Your link</p>
        <p className="break-all font-mono text-[12.5px]" data-utm-link>
          {link || "Enter a valid page"}
        </p>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={copy} disabled={!link} className="btn-dark !px-4 !py-2 !text-[10px]">
            {copied ? "Copied ✓" : "Copy link"}
          </button>
          {link && (
            <a href={link} target="_blank" rel="noopener noreferrer" className="btn-outline !px-4 !py-2 !text-[10px]">
              Test it ↗
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
