import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import { cardSelect } from "@/lib/product-query";
import { collectionsFor } from "@/lib/collections";
import { parseStringList } from "@/lib/catalog";
import { homeRows } from "@/lib/home-picks";
import { emptyCollectionSlugs } from "@/lib/catalog-cache";
import { showStoreScore, storeRating, verifiedReviewIds } from "@/lib/reviews";
import VerifiedBadge from "@/components/VerifiedBadge";
import ProductCard from "@/components/ProductCard";
import StarRating from "@/components/StarRating";
import Carousel from "@/components/Carousel";
import PhotoMark from "@/components/PhotoMark";
import RecentlyViewed from "@/components/RecentlyViewed";
import FavouritesReminder from "@/components/FavouritesReminder";
import HeroSlider, { type HeroSlide } from "@/components/HeroSlider";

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
const homeFaqs: { q: string; a: string; link?: { href: string; label: string } }[] = [
  {
    q: "Where can I buy bras and lingerie online in Pakistan?",
    a: `${site.name} delivers bras, panties, nightwear and shapewear to every city in Pakistan, with Cash on Delivery and free delivery over ${formatPrice(site.freeShippingThresholdCents)}.`,
  },
  {
    q: "How do I find my bra size?",
    a: "Measure snugly under your bust and loosely across the fullest part, then enter both into our bra size calculator. It suggests your size and two sister sizes to try.",
    link: { href: "/size-guide", label: "Open the size calculator" },
  },
  {
    q: "Do I pay when the parcel arrives?",
    a: "Yes. Choose Cash on Delivery at checkout and pay the rider in cash when your parcel arrives. It is available in every city in Pakistan.",
  },
  {
    q: "How long does delivery take, and what does it cost?",
    a: `${site.deliveryNote}. Delivery is a flat ${formatPrice(site.shippingFlatCents)} anywhere in Pakistan, and free on orders over ${formatPrice(site.freeShippingThresholdCents)}.`,
  },
  {
    q: "Can I exchange if the size is wrong?",
    a: `Yes. Exchange unworn items with tags attached within ${site.exchangeDays} days of delivery. For hygiene reasons, panties can only be exchanged if still sealed.`,
  },
];

// The collection pages shoppers search for most, linked below the fold.
const popularPages = [
  { href: "/shop/padded-bras", label: "Padded bras" },
  { href: "/shop/non-padded-bras", label: "Non-padded cotton bras" },
  { href: "/shop/wire-free-bras", label: "Wire-free bras" },
  { href: "/shop/push-up-bras", label: "Push-up bras" },
  { href: "/shop/t-shirt-bras", label: "T-shirt bras" },
  { href: "/shop/lace-bras", label: "Lace bras" },
  { href: "/shop/bralettes", label: "Bralettes" },
  { href: "/shop/sports-bras", label: "Sports bras" },
  { href: "/shop/beginner-bras", label: "First bras for girls" },
  { href: "/shop/panties", label: "Panties" },
  { href: "/shop/seamless-lingerie", label: "Seamless underwear" },
  { href: "/shop/nighties", label: "Nighties & gown sets" },
  { href: "/shop/pyjama-sets", label: "Pyjama sets & night suits" },
  { href: "/shop/shapewear", label: "Body shapers" },
  { href: "/shop/camisoles-slips", label: "Camisoles" },
  { href: "/shop/bridal-lingerie", label: "Bridal lingerie" },
  { href: "/shop/bridal-nightwear", label: "Bridal nightwear" },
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

// Category tile pictures (public/home, 800x1000 like the tile): one hand-picked
// product photo per category, whitened and set to the same scale so the row matches.
const tile = (name: string) => `/home/category-${name}.jpg`;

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
// header menu. Every tile shows a real product from that category (logo-free).
// A category with nothing in stock is left out until it is restocked,
// and the rest stay centred. On smaller screens the row slides sideways (swipe,
// or the arrows on tablets).
const categories = [
  { href: "/shop/bras", title: "Bras", image: tile("bras") },
  { href: "/shop/panties", title: "Panties", image: tile("panties") },
  { href: "/shop/bra-panty-sets", title: "Sets", image: tile("sets") },
  { href: "/shop/nightwear", title: "Nightwear", image: tile("nightwear") },
  { href: "/shop/shapewear", title: "Shapewear", image: tile("shapewear") },
  { href: "/shop/camisoles-slips", title: "Camisoles", image: tile("camisoles") },
  { href: "/shop/bridal-lingerie", title: "Bridal", image: tile("bridal") },
];

// Item widths. Phones show two and a bit, so the next one invites a swipe.
/** Category tiles: six across from tablets up, or seven on desktop when all seven show. */
const categoryItem = (count: number) =>
  `w-[27vw] min-[420px]:w-[24vw] sm:w-[19vw] md:w-[calc((100%-80px)/6)] ${count > 6 ? "lg:w-[calc((100%-96px)/7)]" : ""}`;
/** Lingerie row: four across on desktop. */
const productItem = "w-[41vw] sm:w-[30vw] md:w-[calc((100%-32px)/3)] lg:w-[calc((100%-48px)/4)]";
/** Nightwear row (beside the picture on desktop): two across, then three on wide screens. */
const nightwearItem = "w-[41vw] sm:w-[30vw] md:w-[calc((100%-32px)/3)] lg:w-[calc((100%-16px)/2)] xl:w-[calc((100%-32px)/3)]";

// Homepage data is cached (tag "catalog"): product saves, orders and reviews
// refresh it in the background (see src/lib/catalog-cache.ts).
const getHomeData = unstable_cache(
  async () => {
    const [products, sales, testimonials, rating] = await Promise.all([
      db.product.findMany({ where: { published: true, stock: { gt: 0 } }, select: cardSelect }),
      db.orderItem.groupBy({
        by: ["productId"],
        where: { productId: { not: null }, order: { status: { not: "CANCELLED" } } },
        _sum: { quantity: true },
      }),
      db.review.findMany({
        where: { rating: { gte: 4 }, product: { published: true } },
        orderBy: { createdAt: "desc" },
        take: 3,
        include: { product: { select: { name: true, slug: true } } },
      }),
      storeRating(),
    ]);
    // Plain objects and arrays (the cache serialises its result as JSON).
    const verifiedIds = [...(await verifiedReviewIds(testimonials))];
    const unitsSold = Object.fromEntries(sales.map((s) => [s.productId!, s._sum.quantity ?? 0]));
    const inStockPages = [
      ...new Set(
        products.flatMap((p) =>
          collectionsFor({ category: p.category, style: p.style, tags: parseStringList(p.tags), onSale: p.compareAtCents != null }).map((c) => c.slug)
        )
      ),
    ];
    return { ...homeRows(products, unitsSold), inStockPages, testimonials, rating, verifiedIds };
  },
  ["home-data-v8"],
  { revalidate: 3600, tags: ["catalog"] }
);

function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** Section heading: label + title (last word in claret) on the left, one link on the right. */
function SectionHeader({
  eyebrow,
  title,
  accent,
  link,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="section-title">
          {title} <em className="font-normal text-gold">{accent}</em>
        </h2>
      </div>
      {link && (
        <Link href={link.href} className="link-caps shrink-0 text-ink">
          {link.label}
          <Arrow />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const [{ lingerie, nightwear, bestSellers, inStockPages, testimonials, rating, verifiedIds }, empty] = await Promise.all([
    getHomeData(),
    emptyCollectionSlugs(),
  ]);
  const shownCategories = categories.filter((c) => inStockPages.includes(c.href.replace("/shop/", "")));
  // Beside the picture only when there are enough pieces to fill the space.
  const nightwearRow = nightwear.length >= 3;

  return (
    <div>
      {/* ————— Hero: full-width photo slider (autoplay, swipe/drag, arrows) ————— */}
      <HeroSlider slides={heroSlides} heading="Ladies undergarments online in Pakistan: bras, panties & nightwear" />

      {/* ————— Shop by category: one centred row that slides sideways on small screens ————— */}
      {shownCategories.length > 0 && (
        <section className="home-section">
          <div className="mb-6 text-center sm:mb-8">
            <p className="eyebrow eyebrow-center">Shop by category</p>
            <h2 className="section-title">
              The <em className="font-normal text-gold">collections</em>
            </h2>
          </div>
          <Carousel label="Shop by category" itemClassName={categoryItem(shownCategories.length)} centred>
            {shownCategories.map((c) => (
              <Link key={c.href} href={c.href} className="group block">
                <span data-photo className="relative block aspect-[4/5] overflow-hidden bg-cream-dark">
                  <Image
                    src={c.image}
                    alt={`${c.title} collection`}
                    fill
                    sizes="(max-width: 640px) 27vw, (max-width: 1024px) 19vw, 200px"
                    className="object-cover transition duration-700 ease-out group-hover:scale-[1.05]"
                  />
                  <PhotoMark />
                </span>
                <span className="mt-2.5 block text-center font-serif text-base transition group-hover:text-gold sm:mt-3 sm:text-lg">
                  {c.title}
                </span>
              </Link>
            ))}
          </Carousel>
          <div className="mt-6 flex justify-center gap-8">
            <Link href="/shop" className="link-caps text-ink">
              Shop all
            </Link>
            <Link href="/shop?sort=new" className="link-caps text-ink">
              New in
            </Link>
          </div>
        </section>
      )}

      {/* ————— The lingerie edit: the strongest bras, sets and briefs in stock
          (lib/home-picks.ts). Becomes "Our best sellers" once pieces really sell ————— */}
      {lingerie.length > 0 && (
        <section className="border-t border-parchment bg-surface">
          <div className="home-section">
            <SectionHeader
              eyebrow={bestSellers ? "Most loved" : "Handpicked by us"}
              title={bestSellers ? "Our best" : "The lingerie"}
              accent={bestSellers ? "sellers" : "edit"}
              link={{ href: "/shop/bras", label: "Shop bras" }}
            />
            <Carousel label={bestSellers ? "Best sellers" : "The lingerie edit"} itemClassName={productItem}>
              {lingerie.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </Carousel>
          </div>
        </section>
      )}

      {/* ————— Nightwear: a campaign picture of our own satin set, with the
          pieces beside it (below it on phones and tablets) ————— */}
      {nightwear.length > 0 && (
        <section className="bg-cream-dark">
          <div className="home-section">
            <div className={nightwearRow ? "grid gap-5 lg:grid-cols-12 lg:gap-6" : ""}>
              <div
                data-photo
                className={`group relative overflow-hidden bg-blush ${
                  nightwearRow ? "aspect-square sm:aspect-[16/9] lg:col-span-5 lg:mb-2 lg:aspect-auto" : "aspect-square sm:aspect-[16/7]"
                }`}
              >
                <Image
                  src="/editorial/satin-evenings.jpg"
                  alt="Woman in our dusty pink satin pyjama set with black feather cuffs"
                  fill
                  sizes={nightwearRow ? "(max-width: 1024px) 100vw, 520px" : "(max-width: 1280px) 100vw, 1232px"}
                  className={`object-cover object-[60%_14%] transition duration-[1.2s] ease-out group-hover:scale-[1.02] sm:object-[60%_5%] ${nightwearRow ? "lg:object-[60%_14%]" : ""}`}
                />
                <PhotoMark />
                <div className="absolute inset-0 flex flex-col items-start p-6 sm:p-10 lg:p-8 xl:p-10">
                  <p className="eyebrow">Nightwear</p>
                  <h2 className="section-title">
                    Evenings
                    <br />
                    <em className="font-normal text-gold">in satin</em>
                  </h2>
                  <p className="mt-3 max-w-[9.5rem] text-[15px] leading-relaxed text-ink-soft sm:text-base">
                    Robes, gowns and pyjama sets.
                  </p>
                  {/* The button's ::after covers the picture, so all of it opens the collection. */}
                  <Link href="/shop/nightwear" className="btn-dark mt-auto px-6 after:absolute sm:px-8 after:inset-0 after:content-['']">
                    Shop nightwear
                  </Link>
                </div>
              </div>
              {nightwearRow && (
                <div className="min-w-0 lg:col-span-7">
                  <Carousel label="Nightwear" itemClassName={nightwearItem}>
                    {nightwear.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </Carousel>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ————— In their words (only once real reviews exist) ————— */}
      {testimonials.length > 0 && (
        <section className="home-section">
          <SectionHeader eyebrow="Word of mouth" title="In their" accent="words" />
          {showStoreScore(rating) && (
            <p className="-mt-3 mb-8 text-base text-ink-soft">
              Rated {rating.average.toFixed(1)} out of 5 across {rating.count.toLocaleString("en-PK")} reviews.
            </p>
          )}
          <div className="grid gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-parchment">
            {testimonials.map((review) => (
              <figure key={review.id} className="flex flex-col items-center px-4 text-center md:px-10">
                <StarRating value={review.rating} size={13} />
                <blockquote className="mt-4 flex-1">
                  <p className="font-serif text-xl leading-snug sm:text-[1.4rem]">“{review.title}”</p>
                  <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-ink-soft">{review.body}</p>
                </blockquote>
                <figcaption className="mt-5 text-[11px] uppercase tracking-[0.2em] text-ink-soft">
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
        </section>
      )}

      {/* Only for returning shoppers: pieces they hearted or opened before. Both
          render nothing otherwise, and then this box disappears too. */}
      <div className="home-section space-y-10 empty:hidden sm:space-y-12">
        <FavouritesReminder />
        <RecentlyViewed className="" />
      </div>

      {/* ————— About the store + FAQ (the descriptive text search engines rank on) ————— */}
      <section className="border-t border-parchment bg-surface">
        <div className="home-section grid gap-10 md:grid-cols-2 md:gap-16">
          <div>
            <p className="eyebrow">{site.name}</p>
            <h2 className="section-title">
              Buy bras &amp; lingerie online <em className="font-normal text-gold">in Pakistan</em>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              {site.name} is an online lingerie store for women in Pakistan who want underwear that fits
              properly, without the awkwardness of a crowded bazaar. Every bra is listed with its band and
              cup sizes. We deliver to Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar,
              Quetta and every other city.
            </p>
            <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.22em]">Popular in the shop</p>
            <ul className="mt-2 flex flex-wrap gap-x-5">
              {popularPages.filter((l) => !empty.includes(l.href.replace("/shop/", ""))).map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-block py-1.5 text-[15px] text-ink-soft underline decoration-parchment underline-offset-4 transition hover:text-gold hover:decoration-gold"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow">Good to know</p>
            <h2 className="section-title">
              Frequently <em className="font-normal text-gold">asked</em>
            </h2>
            <div className="mt-4 divide-y divide-parchment border-y border-parchment">
              {homeFaqs.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-base">
                    {f.q}
                    <span className="text-xl font-light text-ink-soft transition group-open:rotate-45" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <p className="pb-4 text-base leading-relaxed text-ink-soft">
                    {f.a}
                    {f.link && (
                      <>
                        {" "}
                        <Link href={f.link.href} className="whitespace-nowrap text-gold underline underline-offset-2">
                          {f.link.label}
                        </Link>
                      </>
                    )}
                  </p>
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
