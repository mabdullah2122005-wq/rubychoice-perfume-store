import { NextRequest } from "next/server";
import sharp from "sharp";
import { PHOTO_MARK_TILE } from "@/lib/photo-mark-tile";

// The copy of a store photo that shoppers get when they SAVE it: the same
// photo with small "RUBY CHOICE" marks printed all over. ContentGuard.tsx
// points the browser's "Save image" here; the pages themselves always show the
// clean photo. /api/photo/products/rc/x/black-1.jpg = marked /products/rc/x/black-1.jpg

const notFound = () => new Response("Not found", { status: 404 });

// Only our own picture folders and photos uploaded in admin (api/media).
const ALLOWED = /^(?:(?:products|editorial|hero|home|banners)(?:\/[\w-][\w.-]*)+|api\/media\/[a-z0-9]{20,40})\.(?:jpe?g|png|webp)$/i;

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  // A query string would only be used to get round the CDN cache.
  if (!ALLOWED.test(path) || path.includes("..") || request.nextUrl.search) return notFound();

  try {
    // Files in public/ are served by the CDN, not stored next to this function.
    const original = await fetch(new URL(`/${path}`, request.nextUrl.origin), { redirect: "error" });
    if (!original.ok) return notFound();

    const marked = await sharp(Buffer.from(await original.arrayBuffer()))
      .rotate()
      .resize({ width: 1200, height: 1500, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .composite([{ input: PHOTO_MARK_TILE, tile: true }])
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();

    const name = path.replace(/^(?:products\/rc|products|api)\//, "").replace(/\.\w+$/, "").replace(/[^\w-]+/g, "-");
    return new Response(new Uint8Array(marked), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(marked.length),
        "Content-Disposition": `inline; filename="ruby-choice-${name}.jpg"`,
        // Kept by the CDN until the next deploy, so each photo is marked about once.
        "Cache-Control": "public, max-age=86400, s-maxage=31536000",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (err) {
    // No marked copy = nothing to save; never fall back to the clean photo.
    console.error("photo: could not make the marked copy of", path, err);
    return notFound();
  }
}
