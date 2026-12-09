import { NextRequest } from "next/server";
import { db } from "@/lib/db";

// Public product photos uploaded in the back office (MediaFile). A photo
// never changes once uploaded (a new upload gets a new id), so browsers and
// the CDN may keep it for a year.
export async function GET(_request: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = /^([a-z0-9]{20,40})\.(jpg|png|webp)$/i.exec(file);
  if (!m) return new Response("Not found", { status: 404 });

  const photo = await db.mediaFile.findUnique({ where: { id: m[1] }, select: { mime: true, data: true } });
  if (!photo) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(photo.data), {
    headers: {
      "Content-Type": photo.mime,
      "Content-Length": String(photo.data.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    },
  });
}
