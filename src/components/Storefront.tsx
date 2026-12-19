import Link from "next/link";
import { draftMode } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { getStorefrontSettings, storefrontClosed } from "@/lib/settings";
import { emptyCollectionSlugs } from "@/lib/catalog-cache";
import Header from "./Header";
import Footer from "./Footer";
import WhatsAppButton from "./WhatsAppButton";
import CoverPage from "./CoverPage";
import CartDrawer from "./CartDrawer";
import CartNotices from "./CartNotices";
import AttributionCapture from "./AttributionCapture";
import FavouritesSync from "./FavouritesSync";
import WelcomeOffer from "./WelcomeOffer";
import PixelLoader from "./PixelLoader";
import ContentGuard from "./ContentGuard";
import { NotForStaff } from "./SessionProvider";

/**
 * The storefront frame (header, footer, bag, WhatsApp, welcome offer, ad
 * pixels) plus the cover-page gate, shared by the (shop), (secure) and
 * (auth) route groups.
 *
 * Nothing here depends on who is visiting, so the shop pages can be
 * pre-built and served from the CDN. While the store is closed the pre-built
 * pages ARE the cover page. Owner/staff preview the real store through
 * Draft Mode (switched on at sign-in / "View store" in admin, see
 * src/lib/preview.ts): their requests skip the cache and are rendered fresh,
 * and only then is the session checked.
 *
 * `gated` = false for the sign-in pages, which must stay reachable while
 * the store is closed (the owner has to get in).
 */
export default async function Storefront({ children, gated }: { children: React.ReactNode; gated: boolean }) {
  const [settings, empty] = await Promise.all([getStorefrontSettings(), emptyCollectionSlugs()]);
  const closed = storefrontClosed(settings);

  let preview: { owner: boolean } | null = null;
  if (closed && (await draftMode()).isEnabled) {
    const user = await getCurrentUser();
    if (user?.role === "ADMIN" || user?.role === "STAFF") preview = { owner: user.role === "ADMIN" };
  }
  if (closed && gated && !preview) return <CoverPage settings={settings} />;

  return (
    <>
      {preview && (
        <div className="bg-wine px-4 py-2 text-center text-xs font-medium text-cream">
          Storefront hidden. Visitors see the{" "}
          {settings.mode === "MAINTENANCE" ? "maintenance" : "launching-soon"} page.
          You&apos;re seeing the store because you&apos;re signed in to the admin.{" "}
          {preview.owner && (
            <Link href="/admin/settings" className="underline">
              Manage
            </Link>
          )}
        </div>
      )}
      <Header announcement={settings.announcement} emptyLinks={empty.map((slug) => `/shop/${slug}`)} />
      <main className="flex-1">{children}</main>
      <Footer emptyLinks={empty.map((slug) => `/shop/${slug}`)} />
      <WhatsAppButton />
      <CartDrawer />
      <CartNotices floating />
      <AttributionCapture />
      <FavouritesSync />
      {/* Saved photos get "RUBY CHOICE" marks (as do computer screenshots); no
          dragging photos out, no Ctrl+S. Photos on the page stay clean. */}
      <ContentGuard />
      {/* Not for the owner/staff, so their own browsing doesn't skew ad data. */}
      <NotForStaff>
        <WelcomeOffer />
        <PixelLoader
          metaPixelId={settings.metaPixelId}
          ga4Id={settings.ga4Id}
          tiktokPixelId={settings.tiktokPixelId}
        />
      </NotForStaff>
    </>
  );
}
