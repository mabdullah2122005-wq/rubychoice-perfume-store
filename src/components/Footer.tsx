import Link from "next/link";
import { site, socialProfiles, type SocialNetwork } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import NewsletterForm from "./NewsletterForm";

const columns = [
  {
    title: "Shop",
    links: [
      { href: "/shop/bras", label: "Bras" },
      { href: "/shop/panties", label: "Panties" },
      { href: "/shop/bra-panty-sets", label: "Bra & panty sets" },
      { href: "/shop/nightwear", label: "Nightwear" },
      { href: "/shop/shapewear", label: "Shapewear" },
      { href: "/shop/camisoles-slips", label: "Camisoles & slips" },
      { href: "/shop/bridal-lingerie", label: "Bridal lingerie" },
      { href: "/shop/sale", label: "Sale" },
    ],
  },
  {
    title: "Client care",
    links: [
      { href: "/size-guide", label: "Size guide & calculator" },
      { href: "/guides", label: "Fit & style guides" },
      { href: "/faq", label: "FAQ" },
      { href: "/track", label: "Track order" },
      { href: "/contact", label: "Contact us" },
      { href: "/about", label: "About Ruby Choice" },
    ],
  },
  {
    title: "Policies",
    links: [
      { href: "/shipping", label: "Shipping & discreet delivery" },
      { href: "/returns", label: "Exchanges & returns" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
      { href: "/account", label: "My account" },
      { href: "/favourites", label: "Favourites" },
    ],
  },
];

const promises = [
  "Discreet packaging",
  "Cash on Delivery",
  `${site.exchangeDays}-day size exchange`,
  `Free delivery over ${formatPrice(site.freeShippingThresholdCents)}`,
];

const socialLabels: Record<SocialNetwork, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
};

function SocialIcon({ network }: { network: SocialNetwork }) {
  const common = { width: 17, height: 17, viewBox: "0 0 24 24", "aria-hidden": true } as const;
  switch (network) {
    case "instagram":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "facebook":
      return (
        <svg {...common} fill="currentColor">
          <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.5V21h3z" />
        </svg>
      );
    case "tiktok":
      return (
        <svg {...common} fill="currentColor">
          <path d="M16.6 3c.3 2.2 1.7 3.6 3.9 3.8v2.7c-1.4 0-2.7-.4-3.9-1.2v6.1c0 3.3-2.4 5.6-5.5 5.6S5.6 17.8 5.6 14.8c0-3.2 2.7-5.6 6.1-5.2v2.9c-1.6-.4-3.2.7-3.2 2.3 0 1.4 1.1 2.5 2.5 2.5s2.6-1 2.6-2.8V3h3z" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...common} fill="currentColor">
          <path d="M21.6 7.2c-.2-.9-.9-1.6-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4c-.9.2-1.6.9-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8c.2.9.9 1.6 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z" />
        </svg>
      );
  }
}

function LinkList({ links }: { links: { href: string; label: string }[] }) {
  return (
    <ul className="space-y-2.5">
      {links.map((l) => (
        <li key={l.label}>
          <Link href={l.href} className="text-sm text-cream/70 transition hover:text-cream">
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Footer() {
  const socials = socialProfiles();
  return (
    <footer className="bg-ink text-cream">
      {/* Promise strip */}
      <ul className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-2 border-b border-cream/10 px-4 py-5 text-[10.5px] uppercase tracking-[0.24em] text-cream/75 sm:px-6">
        {promises.map((p) => (
          <li key={p} className="flex items-center gap-3">
            <span className="h-1 w-1 rotate-45 bg-champagne" aria-hidden="true" />
            {p}
          </li>
        ))}
      </ul>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 md:grid md:grid-cols-12 md:gap-10">
        {/* Brand + newsletter */}
        <div className="md:col-span-5">
          <p className="font-serif text-[1.7rem] font-medium tracking-[0.24em]">{site.name.toUpperCase()}</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.5em] text-cream/55">Lingerie &amp; Nightwear</p>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-cream/70">
            Bras, panties, nightwear and shapewear for every woman in Pakistan, in sizes
            30A–44DD, delivered in plain packaging with Cash on Delivery.
          </p>
          {socials.length > 0 && (
            <ul className="mt-6 flex gap-2.5" aria-label="Follow Ruby Choice">
              {socials.map(({ network, url }) => (
                <li key={network}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer me"
                    aria-label={`Ruby Choice on ${socialLabels[network]}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/20 text-cream/80 transition hover:border-champagne hover:text-champagne"
                  >
                    <SocialIcon network={network} />
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8">
            <p className="mb-1 font-serif text-xl italic">Join the list</p>
            <p className="mb-4 text-xs text-cream/60">
              New collections and private offers, plus 10% off your first order.
            </p>
            <NewsletterForm dark />
          </div>
        </div>

        {/* Mobile: collapsible drawers (tap to open) */}
        <div className="mt-10 divide-y divide-cream/10 border-y border-cream/10 md:hidden">
          {columns.map((col) => (
            <details key={col.title} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[11px] uppercase tracking-[0.24em]">
                {col.title}
                <svg
                  width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="1.6"
                  className="text-cream/60 transition group-open:rotate-180"
                  aria-hidden="true"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <div className="pb-5">
                <LinkList links={col.links} />
              </div>
            </details>
          ))}
        </div>

        {/* Desktop: expanded columns */}
        {columns.map((col, i) => (
          <div key={col.title} className={`hidden md:block ${i === 0 ? "md:col-span-2 md:col-start-7" : "md:col-span-2"}`}>
            <p className="mb-5 text-[11px] uppercase tracking-[0.24em] text-champagne">{col.title}</p>
            <LinkList links={col.links} />
          </div>
        ))}
      </div>

      <div className="border-t border-cream/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-[11px] tracking-wide text-cream/55 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} {site.legalName}. All rights reserved.</p>
          <p>Customer care on WhatsApp {site.whatsapp.display}</p>
        </div>
      </div>
    </footer>
  );
}
