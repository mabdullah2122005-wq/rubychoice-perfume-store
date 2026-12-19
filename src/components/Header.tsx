"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "./CartProvider";
import { useFavourites } from "./FavouritesProvider";
import SearchBar from "./SearchBar";
import { isStaffRole, useSession } from "./SessionProvider";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";

type NavLink = { href: string; label: string; children?: { href: string; label: string }[]; accent?: boolean };

const allNavLinks: NavLink[] = [
  {
    href: "/shop/bras",
    label: "Bras",
    children: [
      { href: "/shop/bras", label: "All bras" },
      { href: "/shop/padded-bras", label: "Padded bras" },
      { href: "/shop/non-padded-bras", label: "Non-padded bras" },
      { href: "/shop/wire-free-bras", label: "Wire-free bras" },
      { href: "/shop/underwired-bras", label: "Underwired bras" },
      { href: "/shop/push-up-bras", label: "Push-up bras" },
      { href: "/shop/t-shirt-bras", label: "T-shirt bras" },
      { href: "/shop/full-coverage-bras", label: "Full-coverage bras" },
      { href: "/shop/cotton-bras", label: "Cotton bras" },
      { href: "/shop/lace-bras", label: "Lace bras" },
      { href: "/shop/bralettes", label: "Bralettes" },
      { href: "/shop/sports-bras", label: "Sports bras" },
      { href: "/shop/beginner-bras", label: "First bras (girls)" },
      { href: "/shop/minimiser-bras", label: "Minimiser bras" },
      { href: "/shop/front-open-bras", label: "Front-open bras" },
      { href: "/shop/plus-size-lingerie", label: "Plus size" },
      { href: "/shop/maternity-nursing-bras", label: "Maternity & nursing" },
    ],
  },
  { href: "/shop/panties", label: "Panties" },
  { href: "/shop/bra-panty-sets", label: "Sets" },
  {
    href: "/shop/nightwear",
    label: "Nightwear",
    children: [
      { href: "/shop/nightwear", label: "All nightwear" },
      { href: "/shop/nighties", label: "Nighties & gown sets" },
      { href: "/shop/pyjama-sets", label: "Pyjama sets" },
      { href: "/shop/bridal-nightwear", label: "Bridal nightwear" },
    ],
  },
  { href: "/shop/shapewear", label: "Shapewear" },
  { href: "/shop/camisoles-slips", label: "Camisoles" },
  { href: "/shop/bridal-lingerie", label: "Bridal" },
  { href: "/shop/sale", label: "Sale", accent: true },
  { href: "/size-guide", label: "Size guide" },
];

const iconBtn = "relative p-1.5 text-ink transition hover:text-gold";

export default function Header({
  announcement,
  emptyLinks = [],
}: {
  announcement?: string;
  /** Collection pages with nothing in them yet: left out of the menu. */
  emptyLinks?: string[];
}) {
  // Looked up in the browser: the page HTML is the same for every visitor.
  const { user } = useSession();
  const staff = isStaffRole(user?.role);
  const hidden = new Set(emptyLinks);
  const navLinks = allNavLinks
    .filter((l) => !hidden.has(l.href))
    .map((l) => (l.children ? { ...l, children: l.children.filter((c) => !hidden.has(c.href)) } : l));
  const { count, openCart } = useCart();
  const { count: favCount } = useFavourites();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  // True while a full-width hero ([data-hero], the homepage slider) is still
  // visible under or below the header: the header then turns to see-through
  // frosted glass so the photo shows through it as the page scrolls.
  const [overHero, setOverHero] = useState(pathname === "/");

  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const hero = document.querySelector("[data-hero]");
      const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 0;
      setOverHero(!!hero && hero.getBoundingClientRect().bottom > headerBottom + 1);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hero-change", schedule); // the hero can mount after the header (streaming)
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hero-change", schedule);
      cancelAnimationFrame(raf);
    };
  }, [pathname]);

  const glass = overHero && !open && !searchOpen;

  return (
    <header ref={headerRef} className="sticky top-0 z-50">
      {/* Announcement bar */}
      <div className="bg-ink text-center text-[10px] font-medium uppercase tracking-[0.2em] text-cream/90 sm:text-[11px] sm:tracking-[0.24em]">
        <p className="px-4 py-2">
          {announcement ||
            `Discreet packaging · Cash on Delivery · Free delivery over ${formatPrice(site.freeShippingThresholdCents)}`}
        </p>
      </div>

      {/* Frosted glass: clear over the hero photo, a little more solid over the rest of the page */}
      <div
        className={`border-b backdrop-blur-xl backdrop-saturate-150 transition-[background-color,border-color] duration-500 ${
          glass ? "border-white/25 bg-cream/45" : "border-parchment bg-cream/85"
        }`}
      >
        {/* Main row: tools · centred logo · bag */}
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:h-[84px] sm:px-6">
          <div className="flex items-center gap-1 sm:gap-3">
            <button
              type="button"
              className={`${iconBtn} lg:hidden`}
              aria-label="Toggle menu"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
                {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M3 7h18M3 12h18M3 17h18" />}
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen((s) => !s)}
              className={`${iconBtn} flex items-center gap-2`}
              aria-label="Search"
              aria-expanded={searchOpen}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.5-4.5" />
              </svg>
              <span className="hidden text-[11px] uppercase tracking-[0.2em] lg:inline">Search</span>
            </button>
            <Link
              href="/track"
              className="ml-3 hidden text-[11px] uppercase tracking-[0.2em] text-ink transition hover:text-gold xl:block"
            >
              Track order
            </Link>
          </div>

          <Link href="/" className="text-center leading-none" aria-label={`${site.name} home`}>
            <span className="block whitespace-nowrap font-logo text-[1.3rem] font-medium tracking-[0.18em] text-ink min-[400px]:text-[1.45rem] sm:text-[2rem] sm:tracking-[0.24em]">
              {site.name.toUpperCase()}
            </span>
            <span
              className={`mt-1 block text-[8.5px] uppercase tracking-[0.42em] transition-colors duration-500 sm:mt-1.5 sm:text-[10px] sm:tracking-[0.5em] ${
                glass ? "text-ink/85" : "text-ink-soft"
              }`}
            >
              Lingerie &amp; Nightwear
            </span>
          </Link>

          <div className="flex items-center justify-end gap-1 sm:gap-3">
            {staff && (
              <Link
                href="/admin"
                className="hidden border border-ink/30 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-ink transition hover:bg-ink hover:text-cream sm:block"
              >
                Admin
              </Link>
            )}
            <Link
              href={user ? "/account" : "/login"}
              className={`${iconBtn} hidden sm:block`}
              aria-label={user ? "My account" : "Sign in"}
              title={user ? user.name : "Sign in"}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
                <circle cx="12" cy="8" r="3.6" />
                <path d="M4.5 20.5c1.3-3.6 4.2-5.2 7.5-5.2s6.2 1.6 7.5 5.2" />
              </svg>
            </Link>
            <Link href="/favourites" className={iconBtn} aria-label={`Favourites, ${favCount} saved`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
                <path d="M12 20.5s-7.5-4.6-9.6-9C.9 8.4 2.9 4.8 6.5 4.8c2.2 0 3.6 1.2 5.5 3.4 1.9-2.2 3.3-3.4 5.5-3.4 3.6 0 5.6 3.6 4.1 6.7-2.1 4.4-9.6 9-9.6 9z" />
              </svg>
              {favCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] font-medium text-cream">
                  {favCount}
                </span>
              )}
            </Link>
            <button type="button" onClick={openCart} className={`${iconBtn} flex items-center gap-2`} aria-label={`Open bag, ${count} items`}>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 8h14l-1.2 12.5H6.2z" />
                <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
              </svg>
              <span className="hidden text-[11px] uppercase tracking-[0.2em] lg:inline">Bag ({count})</span>
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[9px] font-medium text-cream lg:hidden">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search — revealed by the search button */}
        {searchOpen && (
          <div className="border-t border-parchment/70 px-4 py-3">
            <div className="mx-auto flex max-w-2xl items-center gap-3">
              <div className="flex-1">
                <SearchBar id="header-search" autoFocus onSearch={() => setSearchOpen(false)} />
              </div>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="shrink-0 text-[11px] uppercase tracking-[0.2em] text-ink-soft hover:text-ink"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Desktop category nav */}
        <nav
          className={`hidden justify-center gap-7 border-t transition-colors duration-500 lg:flex xl:gap-10 ${
            glass ? "border-white/25" : "border-parchment/70"
          }`}
          aria-label="Main"
        >
          {navLinks.map((l) =>
            l.children ? (
              <div key={l.label} className="group relative">
                <Link
                  href={l.href}
                  className="flex items-center gap-1 py-3.5 text-[11.5px] uppercase tracking-[0.2em] text-ink transition hover:text-gold"
                  aria-haspopup="true"
                >
                  <span className="nav-word">{l.label}</span>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </Link>
                <div className={`invisible absolute top-full z-50 ${l.children.length > 8 ? "-left-5 grid w-[27rem] grid-cols-2" : "left-1/2 w-60 -translate-x-1/2"} translate-y-1 border border-parchment bg-surface py-3 opacity-0 shadow-xl shadow-ink/5 transition group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100`}>
                  {l.children.map((c) => (
                    <Link
                      key={c.href}
                      href={c.href}
                      className="block px-5 py-2 text-[13px] text-ink-soft transition hover:bg-surface-2 hover:text-gold"
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              // "Sale" is plain text like the rest, just in red and a touch bolder.
              <Link
                key={l.label}
                href={l.href}
                className={`py-3.5 text-[11.5px] uppercase tracking-[0.2em] transition ${
                  l.accent ? "font-semibold text-wine hover:text-gold" : "text-ink hover:text-gold"
                }`}
              >
                <span className="nav-word">{l.label}</span>
              </Link>
            )
          )}
        </nav>

        {/* Mobile menu */}
        {open && (
          <nav
            className="max-h-[calc(100dvh-7rem)] overflow-y-auto border-t border-parchment bg-cream px-5 pb-6 pt-2 lg:hidden"
            key={pathname}
            aria-label="Main"
          >
            {navLinks.map((l) =>
              l.children ? (
                <details key={l.label} className="group border-b border-parchment/70">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-[12px] uppercase tracking-[0.2em] text-ink">
                    {l.label}
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-ink-soft transition group-open:rotate-180" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </summary>
                  <div className="grid grid-cols-2 gap-x-4 pb-3">
                    {l.children.map((c) => (
                      <Link
                        key={c.href}
                        href={c.href}
                        onClick={() => setOpen(false)}
                        className="py-2 text-sm text-ink-soft"
                      >
                        {c.label}
                      </Link>
                    ))}
                  </div>
                </details>
              ) : (
                <Link
                  key={l.label}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`block border-b border-parchment/70 py-3.5 text-[12px] uppercase tracking-[0.2em] transition ${
                    l.accent ? "font-semibold text-wine" : "text-ink"
                  }`}
                >
                  {l.label}
                </Link>
              )
            )}
            <Link
              href="/favourites"
              onClick={() => setOpen(false)}
              className="block border-b border-parchment/70 py-3.5 text-[12px] uppercase tracking-[0.2em] text-ink-soft transition hover:text-ink"
            >
              Favourites{favCount > 0 ? ` (${favCount})` : ""}
            </Link>
            <Link
              href="/track"
              onClick={() => setOpen(false)}
              className="block border-b border-parchment/70 py-3.5 text-[12px] uppercase tracking-[0.2em] text-ink-soft transition hover:text-ink"
            >
              Track order
            </Link>
            <div className="mt-5 flex gap-3">
              <Link
                href={user ? "/account" : "/login"}
                onClick={() => setOpen(false)}
                className="btn-outline flex-1 !py-3"
              >
                {user ? "My account" : "Sign in"}
              </Link>
              {staff && (
                <Link href="/admin" onClick={() => setOpen(false)} className="btn-dark flex-1 !py-3">
                  Admin
                </Link>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
