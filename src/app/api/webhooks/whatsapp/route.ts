import { NextRequest, NextResponse, after } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { handleWhatsAppWebhook, type WebhookPayload } from "@/lib/whatsapp";

// Meta's WhatsApp Cloud API webhook (set it up in the Meta app: callback URL
// https://rubychoice.com/api/webhooks/whatsapp, verify token =
// WHATSAPP_VERIFY_TOKEN, subscribe to "messages"). See docs/WHATSAPP_SETUP.md.
//   GET  = Meta checking the URL once ("hub.challenge" echo)
//   POST = customer replies/taps and delivery receipts, signed with the app
//          secret (X-Hub-Signature-256); anything unsigned is refused.

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const token = process.env.WHATSAPP_VERIFY_TOKEN;
  if (token && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === token) {
    return new NextResponse(q.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

function signedByMeta(raw: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const want = Buffer.from(`sha256=${createHmac("sha256", secret).update(raw, "utf8").digest("hex")}`);
  const got = Buffer.from(header);
  return want.length === got.length && timingSafeEqual(want, got);
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (!signedByMeta(raw, request.headers.get("x-hub-signature-256"))) {
    return NextResponse.json({ error: "Bad signature" }, { status: 401 });
  }
  let payload: WebhookPayload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad JSON" }, { status: 400 });
  }
  // Answer Meta at once (it retries slow webhooks), then do the work.
  after(() => handleWhatsAppWebhook(payload).catch((e) => console.error("whatsapp webhook failed:", e)));
  return NextResponse.json({ ok: true });
}
