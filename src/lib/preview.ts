import { draftMode } from "next/headers";
import { getStoreSettings, storefrontClosed } from "./settings";

/**
 * Owner/staff preview of a closed store.
 *
 * Visitors get the pre-built pages from the CDN, which are the cover page
 * while the store is closed. Owner/staff need to see the real store behind
 * it, so for them Draft Mode is switched on: their requests skip the cache
 * and are rendered fresh, and the storefront layout (Storefront.tsx) then
 * checks their session before showing the store. Draft Mode only bypasses
 * the cache; the role check is what grants the preview.
 *
 * Called from route handlers only (it sets/clears a cookie): sign-in,
 * sign-out, /api/preview ("View store" in admin) and the settings save.
 * While the store is open it is switched off, so staff see the same fast
 * cached pages as everyone else.
 */
export async function syncStaffPreview(role: string | null | undefined): Promise<void> {
  const draft = await draftMode();
  const staff = role === "ADMIN" || role === "STAFF";
  const closed = staff ? storefrontClosed(await getStoreSettings()) : false;
  if (staff && closed) {
    if (!draft.isEnabled) draft.enable();
  } else if (draft.isEnabled) {
    draft.disable();
  }
}
