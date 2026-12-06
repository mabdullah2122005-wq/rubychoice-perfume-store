import Link from "next/link";
import { site } from "@/lib/site";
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
    title: "Help",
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

function LinkList({ links }: { links: { href: string; label: string }[] }) {
  return (
    <ul className="space-y-2">
      {links.map((l) => (
        <li key={l.label}>
          <Link href={l.href} className="text-sm text-ink-soft transition hover:text-gold">
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Footer() {
  return (
    <footer className="border-t border-parchment bg-cream-dark">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14 md:grid md:grid-cols-5 md:gap-10">
        {/* Brand + newsletter */}
        <div className="md:col-span-2">
          <p className="font-serif text-2xl tracking-[0.18em] text-gradient-ink">
            {site.name.toUpperCase()}
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">
            Bras, panties, nightwear and shapewear for every woman in Pakistan,
            in sizes 30A–44DD, delivered in plain packaging with Cash on Delivery.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="chip">Discreet packaging</span>
            <span className="chip">Cash on Delivery</span>
            <span className="chip">{site.exchangeDays}-day size exchange</span>
          </div>
          <div className="mt-6">
            <p className="mb-2 text-xs uppercase tracking-widest text-ink-soft">
              Get 10% off your first order
            </p>
            <NewsletterForm />
          </div>
        </div>

        {/* Mobile: collapsible drawers (tap to open) */}
        <div className="mt-8 divide-y divide-parchment border-y border-parchment md:hidden">
          {columns.map((col) => (
            <details key={col.title} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-xs uppercase tracking-widest text-ink">
                {col.title}
                <svg
                  width="16" height="16" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="1.6"
                  className="text-ink-soft transition group-open:rotate-180"
                  aria-hidden="true"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <div className="pb-4">
                <LinkList links={col.links} />
              </div>
            </details>
          ))}
        </div>

        {/* Desktop: expanded columns */}
        {columns.map((col) => (
          <div key={col.title} className="hidden md:block">
            <p className="mb-3 text-xs uppercase tracking-widest text-ink-soft">{col.title}</p>
            <LinkList links={col.links} />
          </div>
        ))}
      </div>

      <div className="border-t border-parchment">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-ink-soft sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} {site.legalName}. All rights reserved.</p>
          <p>
            Cash on Delivery nationwide · Free delivery over {formatPrice(site.freeShippingThresholdCents)} · WhatsApp{" "}
            {site.whatsapp.display}
          </p>
        </div>
      </div>
    </footer>
  );
}
