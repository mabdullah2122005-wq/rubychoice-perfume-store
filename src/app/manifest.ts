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
      { src: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
    ],
  };
}
