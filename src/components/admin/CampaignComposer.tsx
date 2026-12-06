"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Status = { kind: "ok" | "error"; text: string } | null;

export default function CampaignComposer({
  subscribers,
  configured,
  adminEmail,
}: {
  subscribers: number;
  configured: boolean;
  adminEmail: string;
}) {
  const [subject, setSubject] = useState("");
  const [heading, setHeading] = useState("");
  const [body, setBody] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Shop now");
  const [ctaUrl, setCtaUrl] = useState("/shop");
  const [busy, setBusy] = useState<"test" | "all" | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [tested, setTested] = useState(false);
  const router = useRouter();

  async function send(test: boolean) {
    if (!test && !window.confirm(`Send “${subject}” to ${subscribers} subscriber${subscribers === 1 ? "" : "s"}? This can't be undone.`)) return;
    setBusy(test ? "test" : "all");
    setStatus(null);
    try {
      const res = await fetch("/api/admin/marketing/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, heading, body, ctaLabel, ctaUrl, test }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const first = data?.fields ? Object.values(data.fields as Record<string, string[]>)[0]?.[0] : null;
        setStatus({ kind: "error", text: first || data?.error || "Could not send." });
        return;
      }
      if (test) setTested(true);
      else router.refresh(); // show it in the history list
      setStatus({
        kind: data.failed ? "error" : "ok",
        text: test
          ? `Test sent to ${adminEmail}. Check your inbox (and spam).`
          : `Sent to ${data.sent} subscriber${data.sent === 1 ? "" : "s"}${data.failed ? `, ${data.failed} failed (see logs)` : ""}.`,
      });
    } catch {
      setStatus({ kind: "error", text: "Network error. Nothing was sent." });
    } finally {
      setBusy(null);
    }
  }

  const ready = subject.trim().length >= 3 && heading.trim().length >= 2 && body.trim().length >= 10;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form className="space-y-3 text-sm" onSubmit={(e) => e.preventDefault()}>
        {!configured && (
          <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Email sending is off: add a <strong>RESEND_API_KEY</strong> (free at resend.com) in Vercel → Settings → Environment Variables,
            then redeploy. You can still write and preview the email.
          </p>
        )}
        <div>
          <label className="mb-1 block text-xs text-ink-soft" htmlFor="c-subject">Subject line</label>
          <input id="c-subject" className="field !py-2" maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="New satin nightwear is here ✨" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-ink-soft" htmlFor="c-heading">Heading</label>
          <input id="c-heading" className="field !py-2" maxLength={120} value={heading} onChange={(e) => setHeading(e.target.value)} placeholder="Evenings in satin" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-ink-soft" htmlFor="c-body">Message (blank line = new paragraph)</label>
          <textarea id="c-body" className="field min-h-[160px] !py-2" maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} placeholder={"Our new satin pyjama sets just landed in lavender, black and ivory.\n\nUse code WELCOME10 for 10% off your first order."} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-ink-soft" htmlFor="c-cta">Button text</label>
            <input id="c-cta" className="field !py-2" maxLength={40} value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-soft" htmlFor="c-url">Button link</label>
            <input id="c-url" className="field !py-2" maxLength={300} value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder="/shop/nightwear" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="button" disabled={!configured || !ready || busy !== null} onClick={() => send(true)} className="btn-outline !px-4 !py-2 !text-[10px] disabled:opacity-50">
            {busy === "test" ? "Sending…" : "Send test to me"}
          </button>
          <button
            type="button"
            disabled={!configured || !ready || busy !== null || subscribers === 0 || !tested}
            onClick={() => send(false)}
            className="btn-dark !px-4 !py-2 !text-[10px] disabled:opacity-50"
            title={!tested ? "Send yourself a test first" : undefined}
          >
            {busy === "all" ? "Sending…" : `Send to ${subscribers} subscriber${subscribers === 1 ? "" : "s"}`}
          </button>
        </div>
        {!tested && configured && <p className="text-xs text-ink-soft">Send yourself a test first; the real send unlocks after it.</p>}
        {status && (
          <p role="status" className={`text-xs ${status.kind === "ok" ? "text-emerald-800" : "text-wine"}`}>
            {status.text}
          </p>
        )}
      </form>

      {/* Preview */}
      <div aria-label="Email preview" className="rounded-lg bg-[#f6f6f4] p-4 sm:p-6">
        <p className="mb-1 text-[11px] text-ink-soft">Subject: <span className="text-ink">{subject || "—"}</span></p>
        <p className="mb-4 text-center font-serif text-base tracking-[0.3em]">RUBY CHOICE</p>
        <div className="rounded-xl border border-[#e7e5e0] bg-white p-5 font-serif">
          <p className="mb-3 text-xl">{heading || "Your heading"}</p>
          {(body || "Your message appears here.").split(/\n\s*\n/).map((p, i) => (
            <p key={i} className="mb-3 whitespace-pre-line text-sm leading-relaxed">
              {p.trim()}
            </p>
          ))}
          {ctaLabel && ctaUrl && (
            <p className="mt-5 text-center">
              <span className="inline-block bg-[#7a1f33] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.2em] text-white">{ctaLabel}</span>
            </p>
          )}
        </div>
        <p className="mt-3 text-center font-sans text-[10.5px] text-ink-soft">Every email includes an unsubscribe link.</p>
      </div>
    </div>
  );
}
