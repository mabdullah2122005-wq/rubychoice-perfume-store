import { NextRequest, NextResponse } from "next/server";
import { getStorefrontSettings, invalidateSettingsCache, storefrontClosed } from "@/lib/settings";
import { csrfGuard, getClientIp, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

// Launch times this server instance has already opened the store for.
const opened = new Set<number>();

// Called by the cover page's countdown when it reaches zero. The storefront
// pages are pre-built (they ARE the cover while the store is closed); once
// the scheduled launch time has passed, this expires them so the next visit
// gets the open store. Before the launch time — or once done — it does
// nothing, so it can't be used to make the pages rebuild over and over.
export async function POST(request: NextRequest) {
  const csrf = csrfGuard(request);
  if (csrf) return csrf;
  if (!rateLimit(`launch-check:${getClientIp(request)}`, 10, 60 * 1000)) {
    return jsonError("Too many requests.", 429);
  }
  const settings = await getStorefrontSettings();
  const launchAt = settings.launchAt?.getTime() ?? 0;
  const open = !storefrontClosed(settings);
  if (open && settings.mode === "COMING_SOON" && launchAt && !opened.has(launchAt)) {
    opened.add(launchAt);
    invalidateSettingsCache();
  }
  return NextResponse.json({ open });
}
