import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { esc } from "@/lib/email";
import { verifyUnsubscribe } from "@/lib/newsletter";

// Signed unsubscribe link from campaign emails. GET shows a confirm button
// (so link-scanning mail filters can't unsubscribe people by prefetching);
// POST removes the address — also used by Gmail/Outlook "one-click"
// unsubscribe via the List-Unsubscribe-Post header.

function page(title: string, body: string, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} | ${esc(site.name)}</title></head>
<body style="margin:0;background:#fbf8f3;color:#1c1517;font-family:Georgia,'Times New Roman',serif;">
<main style="max-width:460px;margin:12vh auto;padding:32px 24px;text-align:center;">
<p style="letter-spacing:6px;font-size:18px;margin:0 0 28px;">${esc(site.name.toUpperCase())}</p>
<h1 style="font-weight:normal;font-size:26px;margin:0 0 14px;">${esc(title)}</h1>
${body}
<p style="margin-top:28px;"><a href="${esc(site.url)}" style="color:#7a1f33;font-family:Arial,sans-serif;font-size:12px;letter-spacing:2px;text-transform:uppercase;">Back to the store</a></p>
</main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

function read(request: NextRequest) {
  const e = (request.nextUrl.searchParams.get("e") ?? "").trim().toLowerCase();
  const t = request.nextUrl.searchParams.get("t") ?? "";
  return { e, t, ok: verifyUnsubscribe(e, t) };
}

const invalid = () =>
  page("This link isn't valid", `<p style="font-size:15px;line-height:1.6;">It may be incomplete. Copy the whole link from the email, or message us on WhatsApp ${esc(site.whatsapp.display)} and we'll remove you.</p>`, 400);

export async function GET(request: NextRequest) {
  const { e, t, ok } = read(request);
  if (!ok) return invalid();
  const action = `/api/newsletter/unsubscribe?${new URLSearchParams({ e, t })}`;
  return page(
    "Unsubscribe?",
    `<p style="font-size:15px;line-height:1.6;">Stop sending emails to <strong>${esc(e)}</strong>?</p>
<form method="post" action="${esc(action)}" style="margin-top:22px;"><button type="submit" style="background:#1c1517;color:#fbf8f3;border:0;padding:14px 30px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:2px;text-transform:uppercase;cursor:pointer;">Unsubscribe</button></form>`
  );
}

export async function POST(request: NextRequest) {
  const { e, ok } = read(request);
  if (!ok) return invalid();
  await db.newsletterSubscriber.deleteMany({ where: { email: e } });
  return page("You're unsubscribed", `<p style="font-size:15px;line-height:1.6;">${esc(e)} won't receive our newsletter any more. Order emails still arrive as usual.</p>`);
}
