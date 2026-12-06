import Script from "next/script";
import PixelRouteEvents from "./PixelRouteEvents";

// Meta Pixel, Google Analytics 4 and TikTok Pixel base code, loaded on the
// storefront only when an ID is set in admin → Marketing. The IDs are
// format-checked again here (digits / G-XXXX / A-Z0-9) and JSON-encoded, so
// nothing but an ID can ever reach the inline script. Shop events
// (AddToCart, Purchase…) are sent from src/lib/track.ts.

export default function TrackingPixels({
  nonce,
  metaPixelId,
  ga4Id,
  tiktokPixelId,
}: {
  nonce?: string;
  metaPixelId: string;
  ga4Id: string;
  tiktokPixelId: string;
}) {
  const meta = /^\d{8,20}$/.test(metaPixelId) ? metaPixelId : "";
  const ga4 = /^G-[A-Z0-9]{4,15}$/.test(ga4Id) ? ga4Id : "";
  const tiktok = /^[A-Z0-9]{10,30}$/.test(tiktokPixelId) ? tiktokPixelId : "";
  if (!meta && !ga4 && !tiktok) return null;

  return (
    <>
      {meta && (
        <Script id="meta-pixel" nonce={nonce} strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(meta)});fbq('track','PageView');`}
        </Script>
      )}
      {ga4 && (
        <>
          <Script id="ga4-src" nonce={nonce} strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`} />
          <Script id="ga4-init" nonce={nonce} strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(ga4)});`}
          </Script>
        </>
      )}
      {tiktok && (
        <Script id="tiktok-pixel" nonce={nonce} strategy="afterInteractive">
          {`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=r;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=r+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load(${JSON.stringify(tiktok)});ttq.page();}(window,document,'ttq');`}
        </Script>
      )}
      <PixelRouteEvents />
    </>
  );
}
