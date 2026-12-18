import { NextResponse } from "next/server";
import { getBackOfficeUser } from "@/lib/staff";
import { adminPulse } from "@/lib/pulse";
import { jsonError } from "@/lib/http";

// Asked every few seconds by every open admin tab (LiveRefresh.tsx): "has
// anything changed?" The answer is only a code, never any data.
export async function GET() {
  if (!(await getBackOfficeUser())) return jsonError("Not signed in.", 401);
  return NextResponse.json({ pulse: await adminPulse() }, { headers: { "Cache-Control": "private, no-store" } });
}
