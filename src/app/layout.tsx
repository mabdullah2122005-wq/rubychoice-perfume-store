import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Jost } from "next/font/google";
import "./globals.css";
import { returnPolicyJsonLd, site, socialProfiles } from "@/lib/site";
import { CartProvider } from "@/components/CartProvider";
import { FavouritesProvider } from "@/components/FavouritesProvider";
import { ToastProvider } from "@/components/ToastProvider";
import { SessionProvider } from "@/components/SessionProvider";

// Bodoni Moda (a classic high-contrast Didone) is the "RUBY CHOICE" logo only
// (`font-logo`). Everything else, headings included, is Jost: a simple, clean
// sans with even strokes. The owner found every serif heading font tried
// (Bodoni, Cormorant, Lora) too sharp, so headings must stay sans-serif.
// `font-serif` is kept as the heading class name but now resolves to Jost.
const logo = Bodoni_Moda({
  variable: "--font-brand",
  subsets: ["latin"],
  axes: ["opsz"],
});

const body = Jost({
  variable: "--font-body",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1c1517",
};

// Static on purpose: this layout must not read the request (headers,
// cookies), or every page would be rendered per visit instead of served
// pre-built from the CDN. The "closed store → noindex" rule lives in the
// (shop)/(secure) layouts; private pages set their own noindex.
export const metadata: Metadata = {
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
    // Proves to Google Search Console / Bing Webmaster Tools that the owner
    // controls this site (HTML-tag method). The Google token is public, not a
    // secret. Keep it: Google checks again now and then, and removing it ends
    // the owner's access to Search Console.
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || "9Ujfn-rqqkPDHlCb1vxm_X5huyuvnmeGtTdnw_LTP30",
      other: process.env.BING_SITE_VERIFICATION
        ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
        : undefined,
    },
    robots: {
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
      logo: `${site.url}/icon-512.png`,
      image: `${site.url}/opengraph-image`,
      description: site.seo.homeDescription,
      address: { "@type": "PostalAddress", addressCountry: "PK" },
      areaServed: { "@type": "Country", name: "Pakistan" },
      currenciesAccepted: "PKR",
      paymentAccepted: "Cash on Delivery",
      hasMerchantReturnPolicy: { ...returnPolicyJsonLd, merchantReturnLink: `${site.url}/returns` },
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

/**
 * Root shell only: fonts, site-wide JSON-LD and the client providers. The
 * storefront frame + cover-page gate are in src/components/Storefront.tsx,
 * used by the (shop), (secure) and (auth) route-group layouts; the back
 * office (/admin) has its own shell.
 */
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-PK" className={`${logo.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(siteJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <SessionProvider>
          <CartProvider>
            <FavouritesProvider>
              <ToastProvider>{children}</ToastProvider>
            </FavouritesProvider>
          </CartProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
