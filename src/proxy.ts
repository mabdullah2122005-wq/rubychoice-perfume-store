import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/auth";
import { PIXEL_HOSTS } from "@/lib/csp";

// Runs only on the private pages (see `config.matcher`): admin, account,
// checkout and the sign-in pages (Node.js runtime in Next 16).
// Responsibilities:
//  1. Strict nonce-based Content-Security-Policy (strict-dynamic). These
//     pages are rendered per request ((secure)/(auth) layouts call
//     connection(); admin reads the session), which nonces require.
//  2. Coarse auth gate for /account and /admin (redirect to /login).
//     Fine-grained authorization (e.g. the ADMIN role) is enforced again
//     server-side in layouts and API handlers against the database.
//
// The public shop pages are pre-built and served from the CDN, so the proxy
// does NOT run for them (it would add a function call to every page view):
// they get a fixed CSP from next.config.ts instead.

// The checkout hands customers to PayFast via a cross-origin form POST, so
// its origin must be allowed in form-action once the gateway is configured.
function payfastFormOrigin(): string {
  if (!process.env.PAYFAST_MERCHANT_ID || !process.env.PAYFAST_SECURED_KEY) return "";
  try {
    return " " + new URL(process.env.PAYFAST_BASE_URL || "https://ipguat.apps.net.pk").origin;
  } catch {
    return "";
  }
}

function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV === "development";
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // unsafe-inline styles: required by React/Next runtime style injection;
    // scripts remain strictly nonce-gated, which is what blocks XSS payloads.
    `style-src 'self' 'unsafe-inline'`,
    // Ad / analytics pixels (only loaded when an ID is set in admin →
    // Marketing) send their events to these hosts.
    `img-src 'self' blob: data:${PIXEL_HOSTS}`,
    `font-src 'self'`,
    `connect-src 'self'${PIXEL_HOSTS}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'${payfastFormOrigin()}`,
    `frame-ancestors 'none'`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Favourites moved to the guest-friendly /favourites page.
  if (pathname === "/account/wishlist") {
    return NextResponse.redirect(new URL("/favourites", request.url));
  }

  // Auth gate for protected areas. /account/wishlist is exempt — it just
  // redirects to the guest-friendly /favourites page (no login needed).
  if (
    (pathname.startsWith("/account") && pathname !== "/account/wishlist") ||
    pathname.startsWith("/admin")
  ) {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const userId = token ? await verifySessionToken(token) : null;
    if (!userId) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Nonce-based CSP for page requests.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);

  // Next reads the nonce from the request's CSP header and puts it on its
  // own scripts; the ad pixels pick it up from those (PixelLoader.tsx).
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

// Exactly PRIVATE_PAGE_PREFIXES in src/lib/csp.ts (matchers must be literal
// strings): these paths get this strict CSP; next.config.ts gives every
// other page the fixed public CSP.
export const config = {
  matcher: [
    {
      source: "/(admin|account|checkout|login|register|forgot|reset)/:path*",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
