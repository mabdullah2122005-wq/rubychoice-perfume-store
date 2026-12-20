import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

// Web app manifest — lets phones "Add to Home Screen" with the brand name
// and colours, and gives search engines another consistent brand signal.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${site.name} — Lingerie & Nightwear`,
    short_name: site.name,
    description: site.seo.homeDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2b1d24",
    lang: "en-PK",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // Android crops this one to its own shape (the letter sits well inside).
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
