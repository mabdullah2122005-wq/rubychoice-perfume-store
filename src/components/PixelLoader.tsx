"use client";

import { useEffect, useState } from "react";
import TrackingPixels from "./TrackingPixels";

/**
 * Mounts the ad pixels after hydration (wrapped in NotForStaff by the
 * storefront layout). Checkout, account and sign-in pages are rendered per
 * request under a strict nonce CSP; there the nonce is read from one of
 * Next's own script tags (the browser keeps it in the `.nonce` property).
 * The cached shop pages have no nonce and allow the pixel hosts instead
 * (CSP in next.config.ts).
 */
export default function PixelLoader(ids: { metaPixelId: string; ga4Id: string; tiktokPixelId: string }) {
  const [nonce, setNonce] = useState<string | null>(null);

  useEffect(() => {
    setNonce(document.querySelector<HTMLScriptElement>("script[nonce]")?.nonce ?? "");
  }, []);

  if (nonce === null) return null;
  return <TrackingPixels nonce={nonce || undefined} {...ids} />;
}
