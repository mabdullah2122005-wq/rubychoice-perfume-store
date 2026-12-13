import { revalidateTag, unstable_cache } from "next/cache";
import { db } from "./db";

export type StoreMode = "LIVE" | "COMING_SOON" | "MAINTENANCE";

export type StoreSettingsData = {
  mode: StoreMode;
  coverTitle: string;
  coverMessage: string;
  launchAt: Date | null;
  announcement: string;
  metaPixelId: string;
  ga4Id: string;
  tiktokPixelId: string;
};

export const defaultSettings: StoreSettingsData = {
  mode: "LIVE",
  coverTitle: "",
  coverMessage: "",
  launchAt: null,
  announcement: "",
  metaPixelId: "",
  ga4Id: "",
  tiktokPixelId: "",
};

// Read on every page render, so cache briefly per server instance — a mode
// change still propagates within seconds, but repeat visitors don't pay a
// database round trip for it.
let cached: { data: StoreSettingsData; at: number } | null = null;
const CACHE_MS = 5_000;

/** Singleton settings row; absent row = a live store with default copy. */
export async function getStoreSettings(): Promise<StoreSettingsData> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;
  const data = await readSettings();
  cached = { data, at: Date.now() };
  return data;
}

async function readSettings(): Promise<StoreSettingsData> {
  const row = await db.storeSettings.findUnique({ where: { id: "main" } });
  if (!row) return defaultSettings;
  const mode: StoreMode = ["LIVE", "COMING_SOON", "MAINTENANCE"].includes(row.mode)
    ? (row.mode as StoreMode)
    : "LIVE";
  const data: StoreSettingsData = {
    mode,
    coverTitle: row.coverTitle,
    coverMessage: row.coverMessage,
    launchAt: row.launchAt,
    announcement: row.announcement,
    metaPixelId: row.metaPixelId,
    ga4Id: row.ga4Id,
    tiktokPixelId: row.tiktokPixelId,
  };
  return data;
}

// The storefront pages are pre-built and served from the CDN, so they read
// the settings through Next's data cache (tag "settings"). A save in admin
// expires it at once, which rebuilds every page with the new mode/copy.
const readCachedSettings = unstable_cache(
  async () => {
    const s = await readSettings();
    // The cache stores JSON, so the date travels as a string.
    return { ...s, launchAt: s.launchAt ? s.launchAt.toISOString() : null };
  },
  ["store-settings-v1"],
  { tags: ["settings"], revalidate: 3600 }
);

/** Settings for the cached storefront pages (see readCachedSettings). */
export async function getStorefrontSettings(): Promise<StoreSettingsData> {
  const s = await readCachedSettings();
  return { ...s, launchAt: s.launchAt ? new Date(s.launchAt) : null };
}

/**
 * Called by the admin settings/pixel APIs so saves apply instantly: clears
 * the in-memory copy and expires the cached storefront pages right away.
 */
export function invalidateSettingsCache(): void {
  cached = null;
  try {
    revalidateTag("settings", { expire: 0 });
  } catch {
    // Outside a request (scripts): nothing cached to expire.
  }
}

/**
 * Whether visitors should see the cover instead of the storefront.
 * A COMING_SOON store whose countdown has elapsed opens automatically —
 * the admin can schedule a launch and sleep through it.
 */
export function storefrontClosed(settings: StoreSettingsData): boolean {
  if (settings.mode === "MAINTENANCE") return true;
  if (settings.mode === "COMING_SOON") {
    return !(settings.launchAt && settings.launchAt.getTime() <= Date.now());
  }
  return false;
}
