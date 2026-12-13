import { NextRequest, NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { csrfGuard } from "@/lib/http";
import { syncStaffPreview } from "@/lib/preview";

export async function POST(request: NextRequest) {
  const csrf = csrfGuard(request);
  if (csrf) return csrf;
  await destroySession();
  await syncStaffPreview(null); // ends any owner/staff store preview
  return NextResponse.json({ ok: true });
}
