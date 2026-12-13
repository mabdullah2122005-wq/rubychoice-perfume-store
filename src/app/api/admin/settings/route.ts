import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { getAdminUser } from "@/lib/auth";
import { actorOf, recordActivity } from "@/lib/activity";

const MODE_LABELS: Record<string, string> = { LIVE: "LIVE (open for orders)", COMING_SOON: "on Coming soon", MAINTENANCE: "in maintenance" };
import { invalidateSettingsCache } from "@/lib/settings";
import { syncStaffPreview } from "@/lib/preview";
import { storeSettingsSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";

export async function PATCH(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const admin = await getAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const body = await readJson(request);
    const parsed = storeSettingsSchema.safeParse(body);
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const data = {
      mode: parsed.data.mode,
      coverTitle: parsed.data.coverTitle,
      coverMessage: parsed.data.coverMessage,
      launchAt: parsed.data.launchAt ?? null,
      announcement: parsed.data.announcement,
    };
    const before = await db.storeSettings.findUnique({ where: { id: "main" }, select: { mode: true, announcement: true } });
    const settings = await db.storeSettings.upsert({
      where: { id: "main" },
      update: data,
      create: { id: "main", ...data },
    });
    invalidateSettingsCache();
    // Closing the store keeps the owner's own view of it; opening it ends
    // the preview so they see the same cached pages as shoppers.
    await syncStaffPreview(admin.role);
    // Log only; doesn't change what the settings do.
    const modeChanged = (before?.mode ?? "") !== settings.mode;
    after(() =>
      recordActivity({
        area: "general",
        kind: modeChanged ? "STORE_MODE" : "STORE_SETTINGS",
        notify: "store",
        quiet: !modeChanged,
        title: modeChanged ? `Store is now ${MODE_LABELS[settings.mode] ?? settings.mode}` : "Store settings changed",
        body: !modeChanged && before?.announcement !== settings.announcement ? `Announcement bar: ${settings.announcement || "(removed)"}` : "",
        href: "/admin/settings",
        actor: actorOf(admin),
      })
    );
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("settings update failed:", error);
    return jsonError("Could not save settings.", 500);
  }
}

// Sent by the settings form a few seconds after a save. A page that was
// already being rebuilt when the mode changed can finish just after the save
// and put the old version (cover / open store) back in the cache for up to
// an hour; expiring the settings tag once more clears it. Changes no data.
export async function POST(request: NextRequest) {
  const csrf = csrfGuard(request);
  if (csrf) return csrf;
  const admin = await getAdminUser();
  if (!admin) return jsonError("Admin access required.", 403);
  invalidateSettingsCache();
  return NextResponse.json({ ok: true });
}
