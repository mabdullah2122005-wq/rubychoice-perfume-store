"use client";

import { useEffect } from "react";
import { useFavourites } from "./FavouritesProvider";
import { useSession } from "./SessionProvider";

const VISITOR_KEY = "rubychoice-visitor";
/** What the store last confirmed, so an unchanged list isn't sent again. */
const SYNCED_KEY = "rubychoice-favourites-synced";

function visitorId(): string {
  const existing = localStorage.getItem(VISITOR_KEY);
  if (existing && /^[A-Za-z0-9_-]{16,64}$/.test(existing)) return existing;
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  const id = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_");
  localStorage.setItem(VISITOR_KEY, id);
  return id;
}

async function send(ids: string, userId: string) {
  const signature = `${userId}:${ids}`;
  try {
    const synced = localStorage.getItem(SYNCED_KEY);
    if (synced === signature || (synced === null && !ids)) return;
    const res = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visitorId: visitorId(), productIds: ids ? ids.split(",") : [] }),
      keepalive: true,
    });
    if (res.ok) localStorage.setItem(SYNCED_KEY, signature);
  } catch {
    // Offline or storage blocked: the hearts still work, and the next change
    // or page load tries again.
  }
}

// One at a time, in order, so an older list can't land after a newer one.
let queue: Promise<void> = Promise.resolve();

/**
 * Sends a copy of the shopper's hearts to the store (api/wishlist) for the
 * "Customer wishlist" panel in admin. Always the whole list, so a missed or
 * failed send is put right by the next one. Someone who never taps a heart
 * gets no visitor number and sends nothing. Renders nothing.
 */
export default function FavouritesSync() {
  const { favourites, ready } = useFavourites();
  const { user, ready: sessionReady } = useSession();
  const ids = favourites.map((f) => f.id).join(",");
  const userId = user?.id ?? "";

  useEffect(() => {
    if (!ready || !sessionReady) return;
    // A short wait, so hearting a few products in a row is one request.
    const timer = setTimeout(() => {
      queue = queue.then(() => send(ids, userId));
    }, 700);
    return () => clearTimeout(timer);
  }, [ids, userId, ready, sessionReady]);

  return null;
}
