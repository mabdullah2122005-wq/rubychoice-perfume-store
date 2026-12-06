import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import { collections } from "@/lib/collections";
import { cardSelect } from "@/lib/product-query";
import ProductCard, { type ProductCardData } from "@/components/ProductCard";
import StarRating from "@/components/StarRating";
import Carousel from "@/components/Carousel";
import HeroSlider from "@/components/HeroSlider";
import RecentlyViewed from "@/components/RecentlyViewed";
import FavouritesReminder from "@/components/FavouritesReminder";
import StorySlider from "@/components/StorySlider";
import BraSizeCalculator from "@/components/BraSizeCalculator";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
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

const heroSlides = [
  { src: "/banners/hero-everyday.svg", alt: "Everyday T-shirt bra and cotton panties" },
  { src: "/banners/hero-bridal.svg", alt: "Ruby lace bridal bra and panty set" },
  { src: "/banners/hero-nightwear.svg", alt: "Satin nighty and cotton pyjama set" },
];

const categoryTiles = ["bras", "panties", "bra-panty-sets", "nightwear", "shapewear", "camisoles-slips"]
  .map((slug) => collections.find((c) => c.slug === slug)!)
  .filter(Boolean);

const needs = [
  "padded-bras",
  "non-padded-bras",
  "push-up-bras",
  "cotton-bras",
  "sports-bras",
  "plus-size-lingerie",
  "maternity-nursing-bras",
  "bridal-lingerie",
  "sale",
].map((slug) => collections.find((c) => c.slug === slug)!);

const trust = [
  { icon: "📦", title: "Discreet packaging", text: "Plain, unbranded parcels" },
  { icon: "💵", title: "Cash on Delivery", text: "Pay when it arrives" },
  { icon: "🔁", title: `${site.exchangeDays}-day exchange`, text: "Wrong size? Swap it" },
  { icon: "📏", title: "Sizes 30A–44DD", text: "Plus S to 4XL" },
];

// Carousel item widths: ~1.6 cards visible on phones (the peek invites a
// swipe), settling into fixed columns on desktop.
const productItem =
  "w-[62vw] min-[420px]:w-[44vw] sm:w-[36vw] md:w-[calc(33.333%-11px)] lg:w-[calc(25%-12px)]";
const reviewItem = "w-[82vw] sm:w-[55vw] md:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]";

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

// Homepage data is cached (fast, and resilient to database cold starts).
// Admin catalog changes call revalidateTag("catalog"), so edits show
// immediately; otherwise it refreshes at most once a minute.
const getHomeData = unstable_cache(
  async () => {
    const [bestSellers, bridal, arrivals, testimonials] = await Promise.all([
      getBestSellers(8),
      db.product.findMany({
        where: { published: true, tags: { array_contains: ["bridal"] } },
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
        take: 8,
        select: cardSelect,
      }),
      db.product.findMany({
        where: { published: true },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: cardSelect,
      }),
      db.review.findMany({
        where: { rating: { gte: 4 }, product: { published: true } },
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { product: { select: { name: true, slug: true } } },
      }),
    ]);
    return { bestSellers, bridal, arrivals, testimonials };
  },
  ["home-data-v2"],
  { revalidate: 60, tags: ["catalog"] }
);

function SectionHeader({
  eyebrow,
  title,
  link,
}: {
  eyebrow: string;
  title: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-7">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">{eyebrow}</p>
        <h2 className="mt-1 font-serif text-2xl sm:text-4xl">{title}</h2>
      </div>
      {link && (
        <Link href={link.href} className="nav-link text-sm font-medium text-gold">
          {link.label}
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const { bestSellers, bridal, arrivals, testimonials } = await getHomeData();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-cream-dark to-cream">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 md:gap-12 md:py-20">
          <div className="animate-fade-up">
            <p className="chip">Lingerie · Nightwear · Shapewear</p>
            <h1 className="mt-5 font-serif text-4xl leading-[1.08] sm:text-5xl md:text-6xl">
              Bras &amp; lingerie that fit,{" "}
              <em className="text-gradient-ink">delivered discreetly</em>
            </h1>
            <p className="mt-5 max-w-md leading-relaxed text-ink-soft">
              Shop bras, panties, nighties and shapewear online in Pakistan, in sizes 30A to
              44DD. Plain packaging, Cash on Delivery and easy size exchanges.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/shop/bras" className="btn-primary">
                Shop bras
              </Link>
              <Link href="/size-guide" className="btn-outline">
                Find my size
              </Link>
            </div>
            <p className="mt-5 flex items-center gap-2 text-xs text-ink-soft">
              <span className="text-gold" aria-hidden="true">●</span>
              Free delivery over {formatPrice(site.freeShippingThresholdCents)} · Orders ship in 1 working day
            </p>
          </div>
          <div className="animate-fade-up md:pl-6">
            <div className="relative mx-auto max-w-[340px] sm:max-w-sm md:max-w-md">
              <HeroSlider slides={heroSlides} />
            </div>
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <section className="border-y border-parchment bg-surface">
        <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-px px-4 sm:px-6 md:grid-cols-4">
          {trust.map((t) => (
            <li key={t.title} className="flex items-center gap-3 py-4 md:justify-center">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream-dark text-lg" aria-hidden="true">
                {t.icon}
              </span>
              <span>
                <span className="block text-sm font-semibold">{t.title}</span>
                <span className="block text-xs text-ink-soft">{t.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Saved-for-later reminder (only for returning shoppers with favourites) */}
      <FavouritesReminder />

      {/* Shop by category */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <SectionHeader eyebrow="Collections" title="Shop by category" link={{ href: "/shop", label: "Shop all →" }} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {categoryTiles.map((cat) => (
            <Link
              key={cat.slug}
              href={`/shop/${cat.slug}`}
              className="group block overflow-hidden rounded-2xl border border-parchment bg-surface transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/10"
            >
              <span className="relative block aspect-[4/5] overflow-hidden bg-cream-dark">
                <Image
                  src={cat.image}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 180px"
                  className="object-cover transition duration-700 group-hover:scale-[1.05]"
                />
              </span>
              <span className="flex items-center justify-between px-3 py-2.5">
                <span className="text-sm font-semibold">{cat.label}</span>
                <span className="text-gold transition group-hover:translate-x-0.5" aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Best sellers */}
      {bestSellers.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16">
          <SectionHeader eyebrow="Most loved" title="Best sellers" link={{ href: "/shop", label: "View all →" }} />
          <Carousel label="Best sellers" itemClassName={productItem}>
            {bestSellers.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 2} />
            ))}
          </Carousel>
        </section>
      )}

      {/* Shop by need */}
      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16">
        <SectionHeader eyebrow="Find what you need" title="Shop by style" />
        <div className="flex flex-wrap gap-2">
          {needs.map((n) => (
            <Link
              key={n.slug}
              href={`/shop/${n.slug}`}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                n.slug === "sale"
                  ? "border-wine/40 text-wine hover:bg-wine hover:text-white"
                  : "border-parchment bg-surface hover:border-gold hover:bg-gold hover:text-white"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Fit finder (inline calculator) */}
      <section className="bg-cream-dark">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">Fit finder</p>
            <h2 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">
              Most women wear the wrong bra size. Find yours in a minute.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-soft">
              All you need is a measuring tape. Measure under your bust and across the
              fullest part, and we&apos;ll suggest your size and the sister sizes to try.
            </p>
            <Link href="/size-guide" className="nav-link mt-4 inline-block text-sm font-medium text-gold">
              How to measure, with size charts →
            </Link>
          </div>
          <BraSizeCalculator />
        </div>
      </section>

      {/* Why Ruby Choice — auto-playing slider (swipe / drag) */}
      <StorySlider />

      {/* Bridal edit */}
      {bridal.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <SectionHeader eyebrow="For the trousseau" title="The bridal edit" link={{ href: "/shop/bridal-lingerie", label: "Shop bridal →" }} />
          <Carousel label="Bridal lingerie" itemClassName={productItem}>
            {bridal.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </Carousel>
        </section>
      )}

      {/* Word of mouth */}
      {testimonials.length > 0 && (
        <section className="border-y border-parchment bg-cream-dark">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <SectionHeader eyebrow="Word of mouth" title="What customers say" />
            <Carousel label="Customer reviews" itemClassName={reviewItem}>
              {testimonials.map((review) => (
                <figure key={review.id} className="card-panel flex h-full flex-col p-5 sm:p-6">
                  <StarRating value={review.rating} />
                  <blockquote className="mt-3 flex-1">
                    <p className="font-serif text-lg italic leading-snug">“{review.title}”</p>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">{review.body}</p>
                  </blockquote>
                  <figcaption className="mt-4 text-xs text-ink-soft">
                    <span className="uppercase tracking-wider">{review.authorName}</span>
                    {" · on "}
                    <Link href={`/product/${review.product.slug}`} className="text-gold-dark hover:underline">
                      {review.product.name}
                    </Link>
                  </figcaption>
                </figure>
              ))}
            </Carousel>
          </div>
        </section>
      )}

      {/* New arrivals */}
      {arrivals.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <SectionHeader eyebrow="Just in" title="New arrivals" link={{ href: "/shop?sort=new", label: "View all →" }} />
          <Carousel label="New arrivals" itemClassName={productItem}>
            {arrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </Carousel>
        </section>
      )}

      {/* About the store + FAQ — the descriptive text search engines rank on. */}
      <section className="border-t border-parchment">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">{site.name}</p>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl">Buy bras &amp; lingerie online in Pakistan</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink-soft">
              <p>
                {site.name} is an online lingerie store made for women in Pakistan who want
                underwear that fits properly, without the awkwardness of buying it in a crowded
                bazaar. Shop{" "}
                <Link href="/shop/padded-bras" className="text-gold-dark underline">padded bras</Link>,{" "}
                <Link href="/shop/non-padded-bras" className="text-gold-dark underline">non-padded cotton bras</Link>,{" "}
                <Link href="/shop/push-up-bras" className="text-gold-dark underline">push-up bras</Link> and{" "}
                <Link href="/shop/sports-bras" className="text-gold-dark underline">sports bras</Link> in band
                sizes 30 to 44 and cups A to DD.
              </p>
              <p>
                Complete your drawer with{" "}
                <Link href="/shop/panties" className="text-gold-dark underline">cotton panties and value packs</Link>,{" "}
                <Link href="/shop/bra-panty-sets" className="text-gold-dark underline">matching bra and panty sets</Link>,{" "}
                <Link href="/shop/nightwear" className="text-gold-dark underline">nighties and pyjama sets</Link>,{" "}
                <Link href="/shop/shapewear" className="text-gold-dark underline">tummy-control shapewear</Link> and{" "}
                <Link href="/shop/camisoles-slips" className="text-gold-dark underline">camisoles and slips</Link>{" "}
                for sheer lawn and chiffon. Getting married? Our{" "}
                <Link href="/shop/bridal-lingerie" className="text-gold-dark underline">bridal lingerie</Link>{" "}
                edit has lace sets and satin gown sets for the trousseau.
              </p>
              <p>
                We deliver to Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar,
                Quetta and every other city in Pakistan in plain, unbranded packaging. Pay with Cash
                on Delivery, and if the size isn&apos;t right, exchange it within {site.exchangeDays} days.
              </p>
            </div>
          </div>
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl">Frequently asked</h2>
            <div className="mt-4 divide-y divide-parchment border-y border-parchment">
              {homeFaqs.map((f) => (
                <details key={f.q} className="group py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium">
                    {f.q} <span className="text-ink-soft transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.a}</p>
                </details>
              ))}
            </div>
            <Link href="/faq" className="nav-link mt-4 inline-block text-sm text-gold">
              More questions →
            </Link>
          </div>
        </div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqJsonLd).replace(/</g, "\\u003c") }}
        />
      </section>

      {/* Only renders for shoppers who have browsed products before */}
      <RecentlyViewed />
    </div>
  );
}
