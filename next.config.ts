import type { NextConfig } from "next";
import { PRIVATE_PAGE_PREFIXES, publicPageCsp } from "./src/lib/csp";

// Non-CSP security headers for every response. The Content-Security-Policy
// is split (see src/lib/csp.ts): private pages get a strict per-request
// nonce CSP from src/proxy.ts; every other page (the pre-built, CDN-served
// shop) gets the fixed one below.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

// Which online payments checkout offers (same test as checkout/page.tsx), for
// the copy on pre-built pages and in the browser: see prepaidLabels() in
// src/lib/site.ts. Only these two words leave the server, never a key.
const demoPayments = process.env.NODE_ENV !== "production";
const onlinePayments = [
  ...(process.env.STRIPE_SECRET_KEY || demoPayments ? ["card"] : []),
  ...((process.env.PAYFAST_MERCHANT_ID && process.env.PAYFAST_SECURED_KEY) || demoPayments ? ["payfast"] : []),
].join(",");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_ONLINE_PAYMENTS: onlinePayments },
  // Always compile from scratch. Next 16.3 turned this build cache on by
  // default, and the first deploy that edited globals.css afterwards went live
  // with the OLD globals.css (new classes missing, homepage unstyled).
  experimental: { turbopackFileSystemCacheForBuild: false },
  // Serve smaller modern formats and cache optimized images aggressively.
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2_592_000, // 30 days
  },
  // One canonical host: www.rubychoice.com and the Vercel alias
  // rubychoice.vercel.app permanently redirect to the bare domain so Google
  // doesn't split ranking signals across copies. The Vercel alias keeps
  // /api/* (cron jobs and payment webhooks may call it by that name).
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.rubychoice.com" }],
        destination: "https://rubychoice.com/:path*",
        permanent: true,
      },
      {
        source: "/:path((?!api/).*)",
        has: [{ type: "host", value: "rubychoice.vercel.app" }],
        destination: "https://rubychoice.com/:path",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        // Every path except the private pages (and API / build assets).
        source: `/((?!${[...PRIVATE_PAGE_PREFIXES, "api", "_next"].join("|")}).*)`,
        headers: [{ key: "Content-Security-Policy", value: publicPageCsp(process.env.NODE_ENV === "development") }],
      },
    ];
  },
};

export default nextConfig;
