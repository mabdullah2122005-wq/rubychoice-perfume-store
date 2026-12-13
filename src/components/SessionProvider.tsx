"use client";

import { createContext, useContext, useEffect, useState } from "react";

// The storefront pages are pre-built and served from the CDN, identical for
// every visitor, so who is signed in is looked up in the browser instead:
// one /api/auth/me call per page load, shared by the header, review form,
// welcome offer and ad pixels. Full page loads after sign-in / sign-out
// (AuthForm, SignOutButton) fetch it again.

export type SessionUser = { id: string; name: string; email: string; role: string };

type Session = {
  user: SessionUser | null;
  /** False until the lookup has finished. */
  ready: boolean;
};

const SessionContext = createContext<Session>({ user: null, ready: false });

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session>({ user: null, ready: false });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .catch(() => ({ user: null }))
      .then((data: { user?: SessionUser | null }) => {
        if (!cancelled) setSession({ user: data.user ?? null, ready: true });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  return useContext(SessionContext);
}

/** Owner or staff (they see the back office and shouldn't skew ad data). */
export function isStaffRole(role: string | undefined): boolean {
  return role === "ADMIN" || role === "STAFF";
}

/**
 * Renders its children only once we know the visitor is NOT owner/staff —
 * used for the welcome offer and the ad pixels.
 */
export function NotForStaff({ children }: { children: React.ReactNode }) {
  const { user, ready } = useSession();
  if (!ready || isStaffRole(user?.role)) return null;
  return <>{children}</>;
}
