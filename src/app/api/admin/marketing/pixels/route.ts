import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { invalidateSettingsCache } from "@/lib/settings";
import { pixelSettingsSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";

// Saves the Meta / GA4 / TikTok IDs. Only these three columns are written;
// the store mode and cover copy are never touched here.
export async function PATCH(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    const user = await staffFor("marketing");
    if (!user) return jsonError("You don't have access to this.", 403);

    const parsed = pixelSettingsSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const pixels = await db.storeSettings.upsert({
      where: { id: "main" },
      update: parsed.data,
      create: { id: "main", ...parsed.data },
      select: { metaPixelId: true, ga4Id: true, tiktokPixelId: true },
    });
    invalidateSettingsCache();
    return NextResponse.json({ pixels });
  } catch (error) {
    console.error("pixel settings update failed:", error);
    return jsonError("Could not save the tracking IDs.", 500);
  }
}
