import Image from "next/image";
import { site } from "@/lib/site";
import type { StoreSettingsData } from "@/lib/settings";
import NewsletterForm from "./NewsletterForm";
import LaunchCountdown from "./LaunchCountdown";
import OwnerPreviewHandoff from "./OwnerPreviewHandoff";

// Full-screen cover shown to visitors while the store is in
// COMING_SOON or MAINTENANCE mode. Owner/staff see the real store through
// the preview (lib/preview.ts); if they land here without it,
// OwnerPreviewHandoff switches it on and brings them back.
export default function CoverPage({ settings }: { settings: StoreSettingsData }) {
  const comingSoon = settings.mode === "COMING_SOON";
  const title =
    settings.coverTitle ||
    (comingSoon ? "Launching soon" : "We'll be right back");
  const message =
    settings.coverMessage ||
    (comingSoon
      ? "Bras, panties, nightwear and shapewear that fit, delivered in plain packaging anywhere in Pakistan, with Cash on Delivery from day one."
      : "The boutique is closed for a short maintenance break. Your carts and orders are safe — please check back in a little while.");
  const showCountdown =
    comingSoon && settings.launchAt !== null && settings.launchAt.getTime() > Date.now();

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <OwnerPreviewHandoff />
      <div className="relative h-[42svh] min-h-[280px] lg:h-auto">
        <Image
          src="/editorial/hero-robe.jpg"
          alt=""
          fill
          preload
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover object-[55%_30%]"
        />
      </div>
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <p className="font-logo text-[1.7rem] font-medium tracking-[0.24em] sm:text-[2.2rem]">
          {site.name.toUpperCase()}
        </p>
        <p className="mt-1.5 text-[10px] uppercase tracking-[0.5em] text-ink-soft">Lingerie &amp; Nightwear</p>
        <span className="ornament mt-8" aria-hidden="true">
          <span className="h-1.5 w-1.5 rotate-45 bg-current" />
        </span>
  
        <h1 className="mt-8 max-w-xl font-serif text-4xl leading-[1.1] sm:text-6xl">
          <em className="font-normal">{title}</em>
        </h1>
        <p className="mt-5 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
          {message}
        </p>
  
        {showCountdown && (
          <div className="mt-10">
            <LaunchCountdown target={settings.launchAt!.toISOString()} />
          </div>
        )}
  
        {comingSoon && (
          <div className="mt-10 w-full max-w-sm">
            <p className="mb-3 text-xs uppercase tracking-[0.25em] text-ink-soft">
              Be first at the counter
            </p>
            <NewsletterForm />
          </div>
        )}
  
        <a
          href={`https://wa.me/${site.whatsapp.number}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-10 text-xs uppercase tracking-[0.2em] text-ink-soft underline-offset-4 hover:underline"
        >
          WhatsApp {site.whatsapp.display}
        </a>
  
        <p className="mt-12 text-[11px] text-ink-soft/70">
          © {new Date().getFullYear()} {site.legalName}
        </p>
      </div>
    </main>
  );
}
