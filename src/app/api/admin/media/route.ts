import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { actorOf } from "@/lib/activity";
import { csrfGuard, jsonError } from "@/lib/http";

// Product photo upload (back office). The form resizes photos in the browser
// first, so they're usually well under the limit. Saved in the database and
// served publicly at /api/media/<id>.<ext>. Type is decided from the file's
// first bytes, never from what the browser claims (no SVG: it can carry script).
const MAX_BYTES = 4 * 1024 * 1024;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function sniffImage(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) {
    return "image/webp"; // RIFF....WEBP
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("products");
    if (!user) return jsonError("You don't have access to this.", 403);
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES + 64 * 1024) {
      return jsonError("That photo is over 4 MB. Please use a smaller one.", 413);
    }

    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return jsonError("Choose a photo to upload.", 400);
    if (file.size === 0) return jsonError("That file is empty.", 400);
    if (file.size > MAX_BYTES) return jsonError("That photo is over 4 MB. Please use a smaller one.", 413);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = sniffImage(bytes);
    if (!mime) return jsonError("Only JPG, PNG or WebP photos can be uploaded.", 415);

    const saved = await db.mediaFile.create({
      data: { mime, size: bytes.length, data: bytes, createdBy: actorOf(user) },
      select: { id: true },
    });
    return NextResponse.json({ url: `/api/media/${saved.id}.${EXT[mime]}` }, { status: 201 });
  } catch (error) {
    console.error("photo upload failed:", error);
    return jsonError("Could not upload the photo.", 500);
  }
}
