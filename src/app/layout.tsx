import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Bodoni_Moda, Cormorant_Garamond, Jost } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import { site, socialProfiles } from "@/lib/site";
import { getCurrentUser } from "@/lib/auth";
import { getStoreSettings, storefrontClosed } from "@/lib/settings";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import CoverPage from "@/components/CoverPage";
import CartDrawer from "@/components/CartDrawer";
import TrackingPixels from "@/components/TrackingPixels";
import AttributionCapture from "@/components/AttributionCapture";
import WelcomeOffer from "@/components/WelcomeOffer";
import { CartProvider } from "@/components/CartProvider";
import { FavouritesProvider } from "@/components/FavouritesProvider";
import { ToastProvider } from "@/components/ToastProvider";

// Bodoni Moda (a classic high-contrast Didone) is the "RUBY CHOICE" logo only
// (`font-logo`). Headings use Cormorant Garamond (`font-serif`): softer and
// less sharp than Bodoni at large sizes. Jost (a clean geometric sans) is for
// body text and labels.
const logo = Bodoni_Moda({
  variable: "--font-brand",
  subsets: ["latin"],
  axes: ["opsz"],
});

const display = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  // 500 is the lightest loaded: regular-weight headings resolve to it, which
  // reads better than Cormorant's thin 400.
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
});

const body = Jost({
  variable: "--font-body",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1c1517",
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  const pathname = (await headers()).get("x-pathname") ?? "/";
  // While the store is closed every URL shows the cover page. The homepage
  // stays indexable so a search for the brand still finds it; every other
  // URL is kept out of the index (it would just be a duplicate cover).
  const hideFromSearch = storefrontClosed(settings) && pathname !== "/";

  return {
    metadataBase: new URL(site.url),
    title: {
      default: site.seo.homeTitle,
      template: `%s | ${site.name}`,
    },
    description: site.seo.homeDescription,
    keywords: site.seo.keywords,
    applicationName: site.name,
    category: "shopping",
    creator: site.name,
    publisher: site.name,
    // No canonical/og:url here — they'd be inherited by every page and point
    // them all at the homepage. Each indexable page sets its own canonical.
    // og/twitter title + description fall back to each page's own.
    // The default share image comes from app/opengraph-image.tsx.
    openGraph: {
      siteName: site.name,
      type: "website",
      locale: "en_PK",
    },
    twitter: {
      card: "summary_large_image",
    },
    // Paste the token from Google Search Console / Bing Webmaster Tools into
    // these env vars (HTML-tag verification method) to prove ownership.
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION
        ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
        : undefined,
    },
    robots: hideFromSearch
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
  };
}

// Machine-readable identity for search engines: who the brand is, and that
// the site has an internal search (Google can surface a sitelinks search box).
const sameAs = [...site.seo.sameAs, ...socialProfiles().map((p) => p.url)];
const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "OnlineStore",
      "@id": `${site.url}/#organization`,
      name: site.name,
      alternateName: ["RubyChoice", "Ruby Choice Lingerie", "Ruby Choice Pakistan"],
      legalName: site.legalName,
      url: site.url,
      logo: `${site.url}/icon.svg`,
      image: `${site.url}/opengraph-image`,
      description: site.seo.homeDescription,
      address: { "@type": "PostalAddress", addressCountry: "PK" },
      areaServed: { "@type": "Country", name: "Pakistan" },
      currenciesAccepted: "PKR",
      paymentAccepted: "Cash on Delivery",
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer service",
        telephone: site.whatsapp.display,
        areaServed: "PK",
        availableLanguage: ["English", "Urdu"],
      },
      ...(sameAs.length ? { sameAs } : {}),
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      name: site.name,
      alternateName: "RubyChoice",
      url: site.url,
      inLanguage: "en-PK",
      publisher: { "@id": `${site.url}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${site.url}/shop?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Reading headers() opts every route into dynamic rendering, which the
  // nonce-based CSP requires (a fresh nonce must be issued per request;
  // Next applies it to its own scripts).
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-pathname") ?? "/";
  const [user, settings] = await Promise.all([getCurrentUser(), getStoreSettings()]);

  // Cover-page gate: while the store is in COMING_SOON/MAINTENANCE mode,
  // visitors see the cover. /login stays reachable (the admin has to get in),
  // /admin has its own auth, and admins browse the real store with a banner.
  const closed = storefrontClosed(settings);
  // Owner and staff preview the real store while it's closed.
  const isAdmin = user?.role === "ADMIN" || user?.role === "STAFF";
  const exemptPath =
    pathname.startsWith("/admin") || pathname.startsWith("/login");
  const showCover = closed && !isAdmin && !exemptPath;
  // The back office is its own app (sidebar + top bar, see admin/layout.tsx):
  // no storefront header, footer, WhatsApp bubble or cart drawer around it.
  const adminApp = pathname.startsWith("/admin");

  return (
    <html lang="en" className={`${logo.variable} ${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(siteJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        {showCover ? (
          <CoverPage settings={settings} />
        ) : (
          <CartProvider>
            <FavouritesProvider>
              <ToastProvider>
                {adminApp ? (
                  <main className="flex-1">{children}</main>
                ) : (
                <>
                {closed && isAdmin && (
                  <div className="bg-wine px-4 py-2 text-center text-xs font-medium text-cream">
                    Storefront hidden — visitors see the{" "}
                    {settings.mode === "MAINTENANCE" ? "maintenance" : "launching-soon"} page.
                    You&apos;re seeing the store because you&apos;re signed in to the admin.{" "}
                    {user?.role === "ADMIN" && (
                      <Link href="/admin/settings" className="underline">
                        Manage
                      </Link>
                    )}
                  </div>
                )}
                <Header
                  user={user ? { name: user.name, role: user.role } : null}
                  announcement={settings.announcement}
                />
                <main className="flex-1">{children}</main>
                <Footer />
                <WhatsAppButton />
                <CartDrawer />
                <AttributionCapture />
                {!isAdmin && <WelcomeOffer />}
                {/* Not for the owner/staff, so their own browsing doesn't skew ad data. */}
                {!isAdmin && (
                  <TrackingPixels
                    nonce={requestHeaders.get("x-nonce") ?? undefined}
                    metaPixelId={settings.metaPixelId}
                    ga4Id={settings.ga4Id}
                    tiktokPixelId={settings.tiktokPixelId}
                  />
                )}
                </>
                )}
              </ToastProvider>
            </FavouritesProvider>
          </CartProvider>
        )}
      </body>
    </html>
  );
}
