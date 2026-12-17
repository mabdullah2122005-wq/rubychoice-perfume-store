import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import { cardSelect } from "@/lib/product-query";
import { showStoreScore, storeRating, verifiedReviewIds } from "@/lib/reviews";
import VerifiedBadge from "@/components/VerifiedBadge";
import ProductCard, { type ProductCardData } from "@/components/ProductCard";
import StarRating from "@/components/StarRating";
import Carousel from "@/components/Carousel";
import PhotoMark from "@/components/PhotoMark";
import RecentlyViewed from "@/components/RecentlyViewed";
import FavouritesReminder from "@/components/FavouritesReminder";
import HeroSlider, { type HeroSlide } from "@/components/HeroSlider";
import { emptyCollectionSlugs } from "@/lib/catalog-cache";
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  // Stays findable even while the store is closed (the (shop) layout keeps
  // every other page out of the index then).
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  openGraph: {
    siteName: site.name,
    type: "website",
    locale: "en_PK",
    url: "/",
    title: site.seo.homeTitle,
    description: site.seo.homeDescription,
  },
};

// Plain-language answers to what shoppers search for. Rendered visibly on
// the page and mirrored as FAQPage markup.
const homeFaqs = [
  {
    q: "Where can I buy bras and lingerie online in Pakistan?",
    a: `${site.name} delivers bras, panties, nightwear and shapewear to every city in Pakistan, in plain packaging, with Cash on Delivery and free delivery over ${formatPrice(site.freeShippingThresholdCents)}.`,
  },
  {
    q: "Is the packaging discreet?",
    a: "Yes. Every order ships in a plain, unbranded mailer with no product details on the outside.",
  },
  {
    q: "How do I find my bra size?",
    a: "Measure snugly under your bust and loosely across the fullest part, then enter both into our bra size calculator. It suggests your size and two sister sizes to try.",
  },
  {
    q: "Can I exchange if the size is wrong?",
    a: `Yes. Exchange unworn items with tags attached within ${site.exchangeDays} days of delivery. For hygiene reasons, panties can only be exchanged if still sealed.`,
  },
];

const homeFaqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: homeFaqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

// A product photo from public/products/rc (1200x1500, the tile's 4:5 shape).
const productPhoto = (path: string) => `/products/rc/${path}.jpg`;

// Hero: finished banners (public/hero/<name>-desktop.jpg 2400×1100 and
// <name>-phone.jpg 1080×1800) in the site's own style. The words are part of
// the pictures (no prices, so nothing goes stale); `alt` repeats them. The
// button is a real link: the pictures leave a gap for it, and `cta` gives its
// spot in % of each picture (measured by the banner generator, see PROJECT_MAP).
const heroSlides: HeroSlide[] = [
  {
    kind: "banner",
    image: "/hero/nightwear-desktop.jpg",
    mobileImage: "/hero/nightwear-phone.jpg",
    alt: "Nightwear: cosy nights, pretty mornings. Pyjama sets, robes and nighties in soft cotton, satin and velvet.",
    href: "/shop/nightwear",
    label: "Nightwear",
    cta: {
      label: "Shop nightwear",
      style: "dark",
      desktop: { x: 8.33, y: 72.28, align: "left" },
      phone: { x: 7.78, y: 88.02, align: "left" },
    },
  },
  {
    kind: "banner",
    image: "/hero/bridal-desktop.jpg",
    mobileImage: "/hero/bridal-phone.jpg",
    alt: "The Bridal Edit: for your new beginning. Satin robe sets and delicate lace, made for the trousseau.",
    href: "/shop/bridal-lingerie",
    label: "Bridal",
    cta: {
      label: "Shop bridal",
      style: "claret",
      desktop: { x: 72.92, y: 73.46, align: "center" },
      phone: { x: 50, y: 88.02, align: "center" },
    },
  },
  {
    kind: "banner",
    image: "/hero/bras-desktop.jpg",
    mobileImage: "/hero/bras-phone.jpg",
    alt: "Bras: find your perfect fit. Lace, padded, push-up and everyday cotton bras in band and cup sizes.",
    href: "/shop/bras",
    label: "Bras",
    cta: {
      label: "Shop bras",
      style: "dark",
      desktop: { x: 50, y: 73.46, align: "center" },
      phone: { x: 50, y: 88.02, align: "center" },
    },
  },
];

// "Shop by category": one centred row of tiles, in the same order as the
// header menu. Every tile shows one hand-picked photo of a real product from
// that category (logo-free, in stock where there was a choice), so the 4:5
// photo fills the 4:5 tile without cropping. Empty categories are left out and
// the rest stay centred. On smaller screens the row slides sideways (swipe, or
// the arrows on tablets).
const categories = [
  { href: "/shop/bras", title: "Bras", image: productPhoto("lace-balconette-bra/red-1") },
  { href: "/shop/panties", title: "Panties", image: productPhoto("period-panty/plum-1") },
  { href: "/shop/bra-panty-sets", title: "Sets", image: productPhoto("bridal-satin-robe-set-with-lace-bralette/maroon-3") },
  { href: "/shop/nightwear", title: "Nightwear", image: productPhoto("feather-trim-satin-pyjama-set/pink-1") },
  { href: "/shop/shapewear", title: "Shapewear", image: productPhoto("thigh-length-body-shaper/skin-1") },
  { href: "/shop/camisoles-slips", title: "Camisoles", image: productPhoto("cotton-camisole/black-1") },
  { href: "/shop/bridal-lingerie", title: "Bridal", image: productPhoto("bridal-satin-robe-set-with-lace-bralette/maroon-1") },
];

// Category tile widths: a peek of the next tile on phones invites a swipe;
// six fit across a tablet (5 gaps of 16px); from lg up every tile is one
// seventh of the row (6 gaps), so the tiles keep their size whether 6 or 7
// categories show, centred.
const categoryItem =
  "w-[27vw] min-[420px]:w-[24vw] sm:w-[19vw] md:w-[calc((100%-80px)/6)] lg:w-[calc((100%-96px)/7)]";

// Signature-edit tile widths: five in a row from lg up (4 gaps of 16px).
const signatureItem =
  "w-[42vw] min-[420px]:w-[34vw] sm:w-[27vw] md:w-[22vw] lg:w-[calc((100%-64px)/5)]";

// Carousel item widths: a peek of the next card on phones invites a swipe;
// four columns on desktop.
const productItem =
  "w-[64vw] min-[420px]:w-[46vw] sm:w-[36vw] md:w-[calc(33.333%-11px)] lg:w-[calc(25%-12px)]";

/**
 * Best sellers ranked by units sold (cancelled orders excluded), topped up
 * with featured products while the store is young.
 */
async function getBestSellers(count: number): Promise<ProductCardData[]> {
  const sold = await db.orderItem.groupBy({
    by: ["productId"],
    where: { productId: { not: null }, order: { status: { not: "CANCELLED" } } },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: count * 2,
  });
  const soldIds = sold.map((g) => g.productId).filter((id): id is string => id !== null);
  const soldProducts = soldIds.length
    ? await db.product.findMany({ where: { id: { in: soldIds }, published: true }, select: cardSelect })
    : [];
  const ranked = soldIds
    .map((id) => soldProducts.find((p) => p.id === id))
    .filter((p): p is (typeof soldProducts)[number] => Boolean(p))
    .slice(0, count);

  if (ranked.length < count) {
    const fill = await db.product.findMany({
      where: { published: true, id: { notIn: ranked.map((p) => p.id) } },
      orderBy: [{ featured: "desc" }, { reviews: { _count: "desc" } }, { createdAt: "desc" }],
      take: count - ranked.length,
      select: cardSelect,
    });
    ranked.push(...fill);
  }
  return ranked;
}

/** First `count` items, preferring ones not already shown elsewhere on the page. */
function preferUnseen<T extends { id: string }>(items: T[], seen: Set<string>, count: number): T[] {
  const fresh = items.filter((p) => !seen.has(p.id));
  return [...fresh, ...items.filter((p) => seen.has(p.id))].slice(0, count);
}

// Homepage data is cached (tag "catalog"): product saves, orders and reviews
// refresh it in the background (see src/lib/catalog-cache.ts).
const getHomeData = unstable_cache(
  async () => {
    const [bestAll, signature, arrivalsAll, testimonials, rating] = await Promise.all([
      getBestSellers(16), // extra candidates so 8 remain after skipping the signature pieces
      // The signature edit: products ticked "Featured on homepage" in admin
      // come first (dearest first), topped up with the dearest other pieces.
      // Sold-out pieces are left out.
      db.product.findMany({
        where: { published: true, stock: { gt: 0 } },
        orderBy: [{ featured: "desc" }, { priceCents: "desc" }],
        take: 8,
        select: cardSelect,
      }),
      db.product.findMany({
        where: { published: true },
        orderBy: { createdAt: "desc" },
        take: 24,
        select: cardSelect,
      }),
      db.review.findMany({
        where: { rating: { gte: 4 }, product: { published: true } },
        orderBy: { createdAt: "desc" },
        take: 3,
        include: { product: { select: { name: true, slug: true } } },
      }),
      storeRating(),
    ]);
    // Plain array (the cache serialises its result as JSON).
    const verifiedIds = [...(await verifiedReviewIds(testimonials))];
    // Keep the product rows varied: each prefers pieces not already shown
    // elsewhere on the page. The signature pieces are chosen first, so the
    // other rows fill in around them.
    const seen = new Set(signature.map((p) => p.id));
    const bestSellers = preferUnseen(bestAll, seen, 8);
    bestSellers.forEach((p) => seen.add(p.id));
    const arrivals = preferUnseen(arrivalsAll, seen, 8);
    return { bestSellers, signature, arrivals, testimonials, rating, verifiedIds };
  },
  ["home-data-v7"],
  { revalidate: 3600, tags: ["catalog"] }
);

/** Shared heading sizes: a large display title (Jost) with one word in claret. */
const displayTitle = "font-serif text-[2.35rem] leading-[1.08] tracking-[-0.01em] sm:text-5xl lg:text-[3.5rem]";

/**
 * Editorial section heading: hairline-led label, a large title whose
 * last word (`accent`) is in claret, and the intro + "view all" link set to
 * the right on wider screens, closed by a hairline.
 */
function SectionHeader({
  eyebrow,
  title,
  accent,
  intro,
  link,
  tone = "light",
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  intro?: string;
  link?: { href: string; label: string };
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div className="mb-9 sm:mb-12">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-12">
        <div className="max-w-2xl">
          <p className={`eyebrow ${dark ? "text-champagne" : ""}`}>{eyebrow}</p>
          <h2 className={`mt-4 ${displayTitle} ${dark ? "text-cream" : ""}`}>
            {title}
            {accent && (
              <>
                {" "}
                <em className={`font-normal ${dark ? "text-champagne" : "text-gold"}`}>{accent}</em>
              </>
            )}
          </h2>
        </div>
        {(intro || link) && (
          <div className="max-w-sm md:pb-1.5 md:text-right">
            {intro && (
              <p className={`text-sm leading-relaxed sm:text-[15px] ${dark ? "text-cream/70" : "text-ink-soft"}`}>{intro}</p>
            )}
            {link && (
              <Link href={link.href} className={`link-caps ${intro ? "mt-4" : ""} ${dark ? "text-cream" : "text-ink"}`}>
                {link.label}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            )}
          </div>
        )}
      </div>
      <div className={`mt-7 h-px sm:mt-9 ${dark ? "bg-cream/15" : "bg-parchment"}`} />
    </div>
  );
}

/** Compact section heading: label + title on the left, one link on the right. */
function CompactHeader({
  eyebrow,
  title,
  accent,
  link,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  link: { href: string; label: string };
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-3 font-serif text-[1.75rem] leading-[1.1] tracking-[-0.01em] sm:text-[2.3rem]">
          {title} <em className="font-normal text-gold">{accent}</em>
        </h2>
      </div>
      <Link href={link.href} className="link-caps shrink-0 text-ink">
        {link.label}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </Link>
    </div>
  );
}

export default async function HomePage() {
  const slugOf = (href: string) => href.replace("/shop/", "");
  const [{ bestSellers, signature, arrivals, testimonials, rating, verifiedIds }, empty] = await Promise.all([
    getHomeData(),
    emptyCollectionSlugs(),
  ]);
  const shownCategories = categories.filter((c) => !empty.includes(slugOf(c.href)));

  return (
    <div>
      {/* ————— Hero: full-width photo slider (autoplay, swipe/drag, arrows) ————— */}
      <HeroSlider slides={heroSlides} heading="Ladies undergarments online in Pakistan: bras, panties & nightwear" />

      {/* Saved-for-later reminder (only for returning shoppers with favourites) */}
      <FavouritesReminder />

      {/* ————— Shop by category: one centred row that slides sideways on small screens ————— */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-7 text-center sm:mb-9">
          <p className="eyebrow eyebrow-center">Shop by category</p>
          <h2 className="mt-3 font-serif text-[1.75rem] leading-[1.1] tracking-[-0.01em] sm:text-[2.3rem]">
            The <em className="font-normal text-gold">collections</em>
          </h2>
        </div>
        <Carousel label="Shop by category" itemClassName={categoryItem} centred>
          {shownCategories.map((c) => (
            <Link key={c.href} href={c.href} className="group block">
              <span data-photo className="relative block aspect-[4/5] overflow-hidden bg-cream-dark">
                <Image
                  src={c.image}
                  alt={`${c.title} collection`}
                  fill
                  sizes="(max-width: 640px) 27vw, (max-width: 1024px) 19vw, 180px"
                  className="object-cover transition duration-700 ease-out group-hover:scale-[1.05]"
                />
                <PhotoMark />
              </span>
              <span className="mt-2.5 block text-center font-serif text-[15px] transition group-hover:text-gold sm:mt-3 sm:text-lg">
                {c.title}
              </span>
            </Link>
          ))}
        </Carousel>
        <div className="mt-7 text-center sm:mt-9">
          <Link href="/shop" className="link-caps text-ink">
            Shop all
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </section>

      {/* ————— Best sellers ————— */}
      {bestSellers.length > 0 && (
        <section className="border-t border-parchment bg-surface">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
            <SectionHeader
              eyebrow="Most loved"
              title="Our best"
              accent="sellers"
              intro="The pieces our customers come back for, again and again."
            />
            <Carousel label="Best sellers" itemClassName={productItem}>
              {bestSellers.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 2} />
              ))}
            </Carousel>
            <div className="mt-10 text-center">
              <Link href="/shop" className="btn-outline">
                View all lingerie
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ————— New in ————— */}
      {arrivals.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeader
            eyebrow="Just arrived"
            title="New"
            accent="in"
            intro="The latest lace, cotton and satin pieces in the store."
            link={{ href: "/shop?sort=new", label: "View all new" }}
          />
          <Carousel label="New arrivals" itemClassName={productItem}>
            {arrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </Carousel>
        </section>
      )}

      {/* ————— The signature edit: a short row of quiet tiles (photo, name,
          price) for the products ticked "Featured on homepage" in admin ————— */}
      {signature.length > 0 && (
        <section className="bg-cream-dark">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
            <CompactHeader
              eyebrow="Handpicked by us"
              title="The signature"
              accent="edit"
              link={{ href: "/shop?sort=price-desc", label: "View all" }}
            />
            <Carousel label="The signature edit" itemClassName={signatureItem}>
              {signature.map((p) => (
                <Link key={p.id} href={`/product/${p.slug}`} className="group block">
                  <span data-photo className="relative block aspect-[4/5] overflow-hidden bg-surface">
                    <Image
                      src={p.image}
                      alt={p.name}
                      fill
                      sizes="(max-width: 640px) 42vw, (max-width: 1024px) 27vw, 240px"
                      className="object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <PhotoMark />
                  </span>
                  {p.style && (
                    <span className="mt-3 block text-[9.5px] uppercase tracking-[0.22em] text-ink-soft sm:text-[10px]">
                      {p.style}
                    </span>
                  )}
                  <span className="mt-1 block truncate text-[15px] transition group-hover:text-gold sm:text-base">
                    {p.name}
                  </span>
                  <span className="mt-1 flex items-baseline gap-2 text-[13px] tracking-wide sm:text-sm">
                    {formatPrice(p.priceCents)}
                    {p.compareAtCents !== null && p.compareAtCents > p.priceCents && (
                      <span className="text-[11px] text-ink-soft line-through sm:text-xs">
                        {formatPrice(p.compareAtCents)}
                      </span>
                    )}
                  </span>
                </Link>
              ))}
            </Carousel>
          </div>
        </section>
      )}

      {/* ————— Nightwear band ————— */}
      <section className="relative">
        <div className="relative h-[70svh] min-h-[420px] max-h-[720px] overflow-hidden">
          <Image
            src="/editorial/robe-sky.jpg"
            alt="Woman in a sky-blue satin robe with a white shawl collar"
            fill
            sizes="100vw"
            className="object-cover object-[50%_30%]"
          />
          <div className="absolute inset-0 bg-ink/35" />
          <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-cream">
            <div className="max-w-xl">
              <p className="eyebrow eyebrow-center text-cream/85">Nightwear</p>
              <h2 className="mt-4 font-serif text-[2.6rem] leading-[1.02] tracking-[-0.01em] sm:text-6xl lg:text-[4.2rem]">
                Evenings <em className="font-normal">in satin</em>
              </h2>
              <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-cream/90">
                Satin pyjamas, wrap robes and nighties, soft and cool through Pakistani summers and
                cosy through winter nights.
              </p>
              <Link href="/shop/nightwear" className="btn-light mt-8">
                Shop nightwear
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ————— In their words ————— */}
      {testimonials.length > 0 && (
        <section className="bg-cream-dark">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
            <SectionHeader
              eyebrow="Word of mouth"
              title="In their"
              accent="words"
              intro={
                showStoreScore(rating)
                  ? `Rated ${rating.average.toFixed(1)} out of 5 across ${rating.count.toLocaleString("en-PK")} reviews.`
                  : "What our customers say about the pieces they bought."
              }
            />
            <div className="grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-parchment">
              {testimonials.map((review) => (
                <figure key={review.id} className="flex flex-col items-center px-4 text-center md:px-10">
                  <StarRating value={review.rating} size={13} />
                  <blockquote className="mt-4 flex-1">
                    <p className="font-serif text-xl italic leading-snug sm:text-[1.4rem]">“{review.title}”</p>
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-soft">{review.body}</p>
                  </blockquote>
                  <figcaption className="mt-5 text-[10.5px] uppercase tracking-[0.22em] text-ink-soft">
                    {review.authorName}
                    <span className="mx-2 text-champagne" aria-hidden="true">·</span>
                    <Link href={`/product/${review.product.slug}`} className="text-gold hover:underline">
                      {review.product.name}
                    </Link>
                    {verifiedIds.includes(review.id) && (
                      <span className="mt-2 block">
                        <VerifiedBadge />
                      </span>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Only renders for shoppers who have browsed products before */}
      <RecentlyViewed />

      {/* ————— About the store + FAQ (the descriptive text search engines rank on) ————— */}
      <section className="border-t border-parchment bg-surface">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-20 md:grid-cols-2 md:gap-16">
          <div>
            <p className="eyebrow">{site.name}</p>
            <h2 className="mt-4 font-serif text-[1.85rem] leading-[1.08] tracking-[-0.01em] sm:text-[2.4rem]">
              Buy bras &amp; lingerie online <em className="font-normal text-gold">in Pakistan</em>
            </h2>
            <div className="mt-5 space-y-3 text-sm leading-relaxed text-ink-soft">
              <p>
                {site.name} is an online lingerie store made for women in Pakistan who want
                underwear that fits properly, without the awkwardness of buying it in a crowded
                bazaar. Shop{" "}
                <Link href="/shop/padded-bras" className="text-gold underline underline-offset-2">padded bras</Link>,{" "}
                <Link href="/shop/non-padded-bras" className="text-gold underline underline-offset-2">non-padded cotton bras</Link>,{" "}
                <Link href="/shop/wire-free-bras" className="text-gold underline underline-offset-2">wire-free bras</Link>,{" "}
                <Link href="/shop/push-up-bras" className="text-gold underline underline-offset-2">push-up bras</Link>,{" "}
                <Link href="/shop/t-shirt-bras" className="text-gold underline underline-offset-2">T-shirt bras</Link>,{" "}
                <Link href="/shop/lace-bras" className="text-gold underline underline-offset-2">lace bras</Link>,{" "}
                <Link href="/shop/bralettes" className="text-gold underline underline-offset-2">bralettes</Link>,{" "}
                <Link href="/shop/sports-bras" className="text-gold underline underline-offset-2">sports bras</Link> and soft{" "}
                <Link href="/shop/beginner-bras" className="text-gold underline underline-offset-2">first bras for girls</Link>,
                each listed with its band and cup sizes.
              </p>
              <p>
                Complete your drawer with{" "}
                <Link href="/shop/panties" className="text-gold underline underline-offset-2">panties</Link>,{" "}
                <Link href="/shop/seamless-lingerie" className="text-gold underline underline-offset-2">seamless no-show underwear</Link>,{" "}
                <Link href="/shop/nighties" className="text-gold underline underline-offset-2">nighties and gown sets</Link>,{" "}
                <Link href="/shop/pyjama-sets" className="text-gold underline underline-offset-2">pyjama sets and night suits</Link>,{" "}
                <Link href="/shop/shapewear" className="text-gold underline underline-offset-2">body shapers</Link> and{" "}
                <Link href="/shop/camisoles-slips" className="text-gold underline underline-offset-2">camisoles</Link>{" "}
                for sheer lawn and chiffon. Getting married? Our{" "}
                <Link href="/shop/bridal-lingerie" className="text-gold underline underline-offset-2">bridal lingerie</Link>{" "}
                and{" "}
                <Link href="/shop/bridal-nightwear" className="text-gold underline underline-offset-2">bridal nightwear</Link>{" "}
                bring together lace bras and satin nighty-and-robe sets for the trousseau.
              </p>
              <p>
                We deliver to Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar,
                Quetta and every other city in Pakistan in plain, unbranded packaging. Pay with Cash
                on Delivery, and if the size isn&apos;t right, exchange it within {site.exchangeDays} days.
              </p>
            </div>
          </div>
          <div>
            <p className="eyebrow">Good to know</p>
            <h2 className="mt-4 font-serif text-[1.85rem] leading-[1.08] tracking-[-0.01em] sm:text-[2.4rem]">
              Frequently <em className="font-normal text-gold">asked</em>
            </h2>
            <div className="mt-5 divide-y divide-parchment border-y border-parchment">
              {homeFaqs.map((f) => (
                <details key={f.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px]">
                    {f.q}
                    <span className="text-lg font-light text-ink-soft transition group-open:rotate-45" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.a}</p>
                </details>
              ))}
            </div>
            <Link href="/faq" className="link-caps mt-6 text-ink">
              More questions
            </Link>
          </div>
        </div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqJsonLd).replace(/</g, "\\u003c") }}
        />
      </section>
    </div>
  );
}
