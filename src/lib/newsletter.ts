import { createHmac, timingSafeEqual } from "node:crypto";
import { site } from "./site";
import { esc, fromAddress, shell } from "./email";

// Newsletter campaigns (admin/marketing) + signed one-click unsubscribe links.

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set.");
  return s;
}

export function unsubscribeToken(email: string): string {
  return createHmac("sha256", secret()).update(`unsubscribe:${email.toLowerCase()}`).digest("base64url").slice(0, 32);
}

export function verifyUnsubscribe(email: string, token: string): boolean {
  if (!email || !token) return false;
  let expected: string;
  try {
    expected = unsubscribeToken(email);
  } catch {
    return false;
  }
  const a = Buffer.from(expected);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function unsubscribeUrl(email: string): string {
  const q = new URLSearchParams({ e: email.toLowerCase(), t: unsubscribeToken(email) });
  return `${site.url}/api/newsletter/unsubscribe?${q}`;
}

export type Campaign = { subject: string; heading: string; body: string; ctaLabel?: string; ctaUrl?: string };

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "campaign";

/** Adds UTM tags to links on our own site so the visits show up as this campaign. */
function withUtm(url: string, campaign: string): string {
  const absolute = url.startsWith("/") ? `${site.url}${url}` : url;
  try {
    const u = new URL(absolute);
    if (u.origin !== new URL(site.url).origin) return absolute;
    u.searchParams.set("utm_source", "newsletter");
    u.searchParams.set("utm_medium", "email");
    u.searchParams.set("utm_campaign", campaign);
    return u.toString();
  } catch {
    return absolute;
  }
}

export function campaignHtml(c: Campaign, unsubscribe: string): string {
  const paragraphs = c.body
    .split(/\n\s*\n/)
    .map((p) => `<p style="font-size:14px;line-height:1.7;margin:0 0 14px;">${esc(p.trim()).replace(/\n/g, "<br/>")}</p>`)
    .join("");
  const cta =
    c.ctaLabel && c.ctaUrl
      ? `<p style="text-align:center;margin:24px 0 8px;"><a href="${esc(withUtm(c.ctaUrl, slug(c.subject)))}" style="display:inline-block;background:#7a1f33;color:#ffffff;text-decoration:none;font-family:Arial,sans-serif;font-size:12px;letter-spacing:2px;text-transform:uppercase;padding:14px 28px;">${esc(c.ctaLabel)}</a></p>`
      : "";
  const html = shell(esc(c.heading), paragraphs + cta);
  const footer = `<p style="text-align:center;font-size:11px;color:#8a8a85;margin:12px 0 28px;font-family:Arial,sans-serif;">You're receiving this because you subscribed at ${esc(site.url.replace(/^https?:\/\//, ""))}. <a href="${esc(unsubscribe)}" style="color:#8a8a85;">Unsubscribe</a></p>`;
  return html.replace("</body></html>", `${footer}</body></html>`);
}

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY);

/**
 * Sends a campaign through Resend's batch API (100 per request, paced under
 * the default rate limit). Each recipient gets their own unsubscribe link.
 */
export async function sendCampaign(c: Campaign, recipients: string[]): Promise<{ sent: number; failed: number }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set.");
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < recipients.length; i += 100) {
    const chunk = recipients.slice(i, i + 100);
    const payload = chunk.map((to) => {
      const unsub = unsubscribeUrl(to);
      return {
        from: fromAddress(),
        to: [to],
        subject: c.subject,
        html: campaignHtml(c, unsub),
        headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      };
    });
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) sent += chunk.length;
    else {
      failed += chunk.length;
      console.error("campaign batch failed:", res.status, await res.text().catch(() => ""));
    }
    if (i + 100 < recipients.length) await new Promise((r) => setTimeout(r, 600));
  }
  return { sent, failed };
}
