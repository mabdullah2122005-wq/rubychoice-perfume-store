import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { actorOf } from "@/lib/activity";
import { csrfGuard, jsonError } from "@/lib/http";

// Upload a receipt / document (PDF or photo, max 4 MB). Returns its id, which
// the expense or document form then saves. Type is decided from the file's
// first bytes, not from what the browser claims.
const MAX_BYTES = 4 * 1024 * 1024;

function sniff(bytes: Uint8Array): string | null {
  const b = (i: number) => bytes[i];
  if (b(0) === 0x25 && b(1) === 0x50 && b(2) === 0x44 && b(3) === 0x46) return "application/pdf"; // %PDF
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return "image/jpeg";
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return "image/png";
  if (b(0) === 0x52 && b(1) === 0x49 && b(2) === 0x46 && b(3) === 0x46 && b(8) === 0x57 && b(9) === 0x45 && b(10) === 0x42 && b(11) === 0x50) {
    return "image/webp"; // RIFF....WEBP
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("finance");
    if (!user) return jsonError("You don't have access to this.", 403);
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES + 64 * 1024) {
      return jsonError("That file is over 4 MB. Take a smaller photo or compress the PDF.", 413);
    }

    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return jsonError("Choose a file to upload.", 400);
    if (file.size === 0) return jsonError("That file is empty.", 400);
    if (file.size > MAX_BYTES) return jsonError("That file is over 4 MB. Take a smaller photo or compress the PDF.", 413);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = sniff(bytes);
    if (!mime) return jsonError("Only PDF, JPG, PNG or WebP files can be uploaded.", 415);

    const name = (file.name || "file").replace(/[^\w.\- ()]+/g, "_").slice(0, 120);
    const saved = await db.storedFile.create({
      data: { name, mime, size: bytes.length, data: bytes, createdBy: actorOf(user) },
      select: { id: true, name: true, size: true, mime: true },
    });
    return NextResponse.json({ file: saved }, { status: 201 });
  } catch (error) {
    console.error("file upload failed:", error);
    return jsonError("Could not upload the file.", 500);
  }
}
