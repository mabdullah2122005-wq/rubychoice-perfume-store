// Content-Security-Policy pieces shared by src/proxy.ts (strict, per-request
// nonce CSP on private pages) and next.config.ts (fixed CSP on the public,
// pre-built shop pages). No imports: next.config.ts loads this file too.

/** Ad / analytics pixels (only loaded when an ID is set in admin → Marketing). */
export const PIXEL_HOSTS =
  " https://www.facebook.com https://connect.facebook.net" +
  " https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com" +
  " https://analytics.tiktok.com https://*.tiktok.com https://*.tiktokw.us";

/** Where the pixel scripts themselves load from. */
const PIXEL_SCRIPT_HOSTS =
  " https://connect.facebook.net https://www.googletagmanager.com https://analytics.tiktok.com";

/**
 * Pages rendered per request under the strict nonce CSP (src/proxy.ts runs
 * on exactly these): the back office, account, checkout and sign-in pages.
 * Everything else is a public page served pre-built from the CDN.
 */
export const PRIVATE_PAGE_PREFIXES = ["admin", "account", "checkout", "login", "register", "forgot", "reset"] as const;

/**
 * Fixed CSP for the pre-built public pages. A per-request nonce can't be
 * used there (the same HTML is served to everyone), so inline scripts are
 * allowed — React escapes all page content, and scripts can still only load
 * from this site and the pixel hosts. Framing, plugins, <base> and form
 * targets stay locked down as on the private pages.
 */
export function publicPageCsp(isDev: boolean): string {
  return [
    `default-src 'self'`,
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${PIXEL_SCRIPT_HOSTS}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' blob: data:${PIXEL_HOSTS}`,
    `font-src 'self'`,
    `connect-src 'self'${PIXEL_HOSTS}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}
