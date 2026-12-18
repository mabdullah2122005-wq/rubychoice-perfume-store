"use client";

import NextLink from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * Link for admin pages. The normal one loads every link on the screen ahead of
 * time, again after each refresh: 25 to 45 requests each time, and the admin
 * refreshes itself (LiveRefresh.tsx). This one only loads ahead the link you
 * point at, touch or tab to.
 */
export default function AdminLink(props: Omit<ComponentProps<typeof NextLink>, "prefetch" | "onMouseEnter" | "onTouchStart" | "onFocus">) {
  const [wanted, setWanted] = useState(false);
  const want = () => setWanted(true);
  return <NextLink {...props} prefetch={wanted ? null : false} onMouseEnter={want} onTouchStart={want} onFocus={want} />;
}
