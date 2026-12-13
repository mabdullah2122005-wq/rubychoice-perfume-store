"use client";

import { useEffect, useState } from "react";
import { isStaffRole, useSession } from "./SessionProvider";

// Shown inside the closed-store cover. The cover is a pre-built page, so an
// owner/staff member lands on it whenever their preview cookie is missing:
// signed in before an update, an admin tab opened before an update, or simply
// after a new deploy (Next makes a new preview cookie value on every build).
// When the signed-in visitor is owner/staff, send them through /api/preview,
// which switches the preview on and comes straight back to this page.
// A short guard stops a loop if the preview still doesn't open.

const KEY = "rc-preview-try";
const WINDOW_MS = 15_000;

export default function OwnerPreviewHandoff() {
  const { user, ready } = useSession();
  const [state, setState] = useState<"idle" | "opening" | "failed">("idle");
  const [target, setTarget] = useState("/");

  useEffect(() => {
    if (!ready || !isStaffRole(user?.role)) return;
    const here = window.location.pathname + window.location.search;
    const url = `/api/preview?to=${encodeURIComponent(here)}`;
    setTarget(url);
    let last = 0;
    try {
      last = Number(sessionStorage.getItem(KEY) ?? 0);
    } catch {}
    if (Date.now() - last < WINDOW_MS) {
      setState("failed");
      return;
    }
    try {
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {}
    setState("opening");
    window.location.replace(url);
  }, [ready, user]);

  if (state === "idle") return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 bg-wine px-4 py-2 text-center text-xs font-medium text-cream">
      {state === "opening" ? (
        "You're signed in to the admin. Opening the store for you…"
      ) : (
        <>
          The store preview didn&apos;t open.{" "}
          <a
            href={target}
            className="underline"
            onClick={() => {
              try {
                sessionStorage.removeItem(KEY);
              } catch {}
            }}
          >
            Try again
          </a>
        </>
      )}
    </div>
  );
}
