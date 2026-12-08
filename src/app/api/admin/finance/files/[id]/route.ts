import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { jsonError } from "@/lib/http";

// View / download an uploaded receipt or document (finance access only).
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await staffFor("finance"))) return jsonError("You don't have access to this.", 403);
  const { id } = await params;
  const file = await db.storedFile.findUnique({ where: { id } });
  if (!file) return jsonError("File not found.", 404);

  const download = request.nextUrl.searchParams.get("download") === "1";
  const safeName = file.name.replace(/["\\\r\n]/g, "_");
  return new NextResponse(new Blob([new Uint8Array(file.data)], { type: file.mime }), {
    headers: {
      "Content-Type": file.mime,
      "Content-Length": String(file.size),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Shown on its own, never able to run scripts or reach the site.
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; object-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
