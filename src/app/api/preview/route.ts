import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { syncStaffPreview } from "@/lib/preview";

// "View store" in the admin top bar: turns the owner/staff preview of a
// closed store on (or off once it's open, see lib/preview.ts), then opens
// the requested storefront page. Only same-site paths are followed.
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  await syncStaffPreview(user?.role);
  const to = request.nextUrl.searchParams.get("to") ?? "/";
  const safe = to.startsWith("/") && !to.startsWith("//") && !to.startsWith("/\\") ? to : "/";
  const res = NextResponse.redirect(new URL(safe, request.url), 303);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
