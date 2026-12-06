import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import { guides } from "@/lib/guides";
import { cardSelect } from "@/lib/product-query";
import { showStoreScore, storeRating, verifiedReviewIds } from "@/lib/reviews";
import VerifiedBadge from "@/components/VerifiedBadge";
import ProductCard, { type ProductCardData } from "@/components/ProductCard";
import StarRating from "@/components/StarRating";
import Carousel from "@/components/Carousel";
import RecentlyViewed from "@/components/RecentlyViewed";
import FavouritesReminder from "@/components/FavouritesReminder";
import BraSizeCalculator from "@/components/BraSizeCalculator";
import HeroSlider, { type HeroSlide } from "@/components/HeroSlider";
import Lookbook, { type Look } from "@/components/Lookbook";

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

const photo = (file: string) => `/products/lingerie-photos/${file}.jpg`;

// Hero slides. Each photo is full width; `side` puts the text beside the
// model on desktop, `position` keeps the model in frame on phones.
const heroSlides: HeroSlide[] = [
  {
    image: "/editorial/hero-robe.jpg",
    alt: "Woman in a blush satin wrap robe in a light, airy room",
    position: "object-[44%_20%] lg:object-[50%_16%]",
    side: "right",
    tone: "dark",
    eyebrow: "The Ruby Choice Edit",
    title: "Bras & lingerie,",
    titleItalic: "made to fit you.",
    text: "Lace, cotton and satin in sizes 30A to 44DD, delivered anywhere in Pakistan in plain, unbranded packaging, with Cash on Delivery.",
    primary: { href: "/shop", label: "Shop the collection" },
    secondary: { href: "/size-guide", label: "Find your size" },
  },
  {
    image: "/editorial/hero-bras.jpg",
    alt: "Nude lace bra and black T-shirt bras laid flat",
    position: "object-[40%_50%] lg:object-[50%_40%]",
    side: "left",
    tone: "light",
    eyebrow: "Everyday essentials",
    title: "The perfect bra,",
    titleItalic: "in your size.",
    text: "Padded, non-padded, push-up and cotton bras from 30A to 44DD. Not sure of your size? Our calculator finds it in a minute.",
    primary: { href: "/shop/bras", label: "Shop bras" },
    secondary: { href: "/size-guide", label: "Size calculator" },
  },
  {
    image: "/editorial/hero-velvet.jpg",
    alt: "Woman in a black velvet robe against a warm wooden wall",
    position: "object-[40%_20%] lg:object-[50%_16%]",
    side: "right",
    tone: "light",
    eyebrow: "Nightwear",
    title: "Velvet, satin",
    titleItalic: "& slow evenings.",
    text: "Robes, pyjama sets and nighties in soft, fluid fabrics, made for staying in.",
    primary: { href: "/shop/nightwear", label: "Shop nightwear" },
  },
  {
    image: "/editorial/hero-bridal.jpg",
    alt: "Woman in an ivory satin pyjama set with lace cuffs",
    position: "object-[36%_20%] lg:object-[50%_14%]",
    side: "right",
    tone: "dark",
    eyebrow: "For the trousseau",
    title: "The Bridal Edit",
    titleItalic: "ivory, lace & satin.",
    text: "Lace sets, satin gown sets and robes for your most important days, gift-wrapped inside a plain parcel.",
    primary: { href: "/shop/bridal-lingerie", label: "Shop bridal" },
  },
];

// Editorial category mosaic. Grid placement (2 columns on phones, 4 on
// desktop) relies on this order: the large Bras tile, a tall Nightwear tile,
// two small tiles beside it, then a final row.
const wide = "(max-width: 1024px) 100vw, 640px";
const narrow = "(max-width: 1024px) 50vw, 320px";
const mosaic = [
  { href: "/shop/bras", title: "Bras", note: "Sizes 30A to 44DD", image: "/editorial/bra-blue-lace-hanger.jpg", span: "col-span-2 row-span-2", sizes: wide, pos: "object-[50%_40%]" },
  { href: "/shop/nightwear", title: "Nightwear", note: "Satin & cotton", image: "/editorial/pyjamas-white.jpg", span: "row-span-2", sizes: narrow, pos: "object-[52%_50%]" },
  { href: "/shop/panties", title: "Panties", note: "Cotton & lace", image: photo("briefs-pastel"), span: "", sizes: narrow, pos: "" },
  { href: "/shop/bra-panty-sets", title: "Sets", note: "Made to match", image: photo("cami-set-black-satin"), span: "", sizes: narrow, pos: "object-[50%_30%]" },
  { href: "/shop/camisoles-slips", title: "Camisoles", note: "Under lawn & chiffon", image: photo("camisoles-stack"), span: "", sizes: narrow, pos: "" },
  { href: "/shop/shapewear", title: "Shapewear", note: "Smooth & seamless", image: photo("brief-nude-lace"), span: "", sizes: narrow, pos: "" },
  { href: "/shop/bridal-lingerie", title: "Bridal", note: "For the trousseau", image: "/editorial/lace-white.jpg", span: "col-span-2", sizes: wide, pos: "" },
];

const promises = [
  { title: "Discreet packaging", text: "Plain, unbranded parcels" },
  { title: "Cash on Delivery", text: "Pay when it arrives" },
  { title: `${site.exchangeDays}-day exchange`, text: "Wrong size? Swap it" },
  { title: "Sizes 30A–44DD", text: "Plus S to 4XL" },
];

// "Shop the look": each photo is the catalog photo of the product it links
// to (so the piece in the picture is the piece you buy). `x`/`y` place the
// "+" hotspot on the garment, in % of the photo. Looks whose product is
// missing or unpublished are skipped.
const lookConfig = [
  { title: "Lavender hour", slug: "satin-pyjama-set", color: "Lavender", image: photo("satin-pj-lavender"), alt: "Woman in a lavender satin pyjama set", x: 57, y: 52 },
  { title: "Black satin", slug: "satin-bow-bra-panty-set", color: "Black", image: photo("cami-set-black-satin"), alt: "Black satin camisole and shorts set laid flat", x: 40, y: 24 },
  { title: "White nights", slug: "full-length-slip", color: "White", image: photo("nightgown-white"), alt: "Woman in a long white nightgown with lace trim", x: 52, y: 58 },
  { title: "After dark", slug: "satin-lace-nighty", color: "Black", image: photo("slip-black-lace"), alt: "Black satin nighty with a lace bodice on a wooden hook", x: 50, y: 50 },
];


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

// Homepage data is cached (fast, and resilient to database cold starts).
// Admin catalog changes call revalidateTag("catalog"), so edits show
// immediately; otherwise it refreshes at most once a minute.
/** First `count` items, preferring ones not already shown elsewhere on the page. */
function preferUnseen<T extends { id: string }>(items: T[], seen: Set<string>, count: number): T[] {
  const fresh = items.filter((p) => !seen.has(p.id));
  return [...fresh, ...items.filter((p) => seen.has(p.id))].slice(0, count);
}

const getHomeData = unstable_cache(
  async () => {
    const [bestAll, bridalAll, arrivalsAll, testimonials, lookProducts, rating] = await Promise.all([
      getBestSellers(16), // extra candidates so 8 remain after skipping lookbook/bridal pieces
      db.product.findMany({
        where: { published: true, tags: { array_contains: ["bridal"] } },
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
      db.product.findMany({
        where: { published: true, slug: { in: lookConfig.map((l) => l.slug) } },
        select: { id: true, slug: true, name: true, priceCents: true, compareAtCents: true },
      }),
      storeRating(),
    ]);
    // Plain array (the cache serialises its result as JSON).
    const verifiedIds = [...(await verifiedReviewIds(testimonials))];
    const looks: Look[] = lookConfig.flatMap(({ slug, color, ...look }) => {
      const p = lookProducts.find((x) => x.slug === slug);
      if (!p) return [];
      const { name, priceCents, compareAtCents } = p;
      return [{ ...look, product: { slug, name, priceCents, compareAtCents, color } }];
    });
    // Keep the product rows varied: each prefers pieces not already shown
    // elsewhere on the page. Smallest pools pick first (lookbook, then the
    // two bridal cards), so the larger rows can fill in around them.
    const seen = new Set(lookProducts.map((p) => p.id));
    const bridal = preferUnseen(bridalAll, seen, 2);
    bridal.forEach((p) => seen.add(p.id));
    const bestSellers = preferUnseen(bestAll, seen, 8);
    bestSellers.forEach((p) => seen.add(p.id));
    const arrivals = preferUnseen(arrivalsAll, seen, 8);
    return { bestSellers, bridal, arrivals, testimonials, looks, rating, verifiedIds };
  },
  ["home-data-v5"],
  { revalidate: 60, tags: ["catalog"] }
);

function Ornament({ className = "" }: { className?: string }) {
  return (
    <span className={`ornament ${className}`} aria-hidden="true">
      <span className="h-1.5 w-1.5 rotate-45 bg-current" />
    </span>
  );
}

/** Shared heading sizes: a large serif display title with one word set in claret italics. */
const displayTitle = "font-serif text-[2.35rem] leading-[1.02] tracking-[-0.01em] sm:text-5xl lg:text-[3.5rem]";

/**
 * Editorial section heading: hairline-led label, a large serif title whose
 * last word (`accent`) is in italics, and the intro + "view all" link set to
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

export default async function HomePage() {
  const { bestSellers, bridal, arrivals, testimonials, looks, rating, verifiedIds } = await getHomeData();
  const journal = guides.slice(0, 3);

  return (
    <div>
      {/* ————— Hero: full-width photo slider (autoplay, swipe/drag, arrows) ————— */}
      <HeroSlider slides={heroSlides} />

      {/* ————— Promise strip ————— */}
      <section className="border-b border-parchment bg-surface">
        <ul className="mx-auto grid max-w-7xl grid-cols-2 px-4 sm:px-6 md:grid-cols-4">
          {promises.map((p, i) => (
            <li
              key={p.title}
              className={`flex flex-col items-center gap-1 px-2 py-5 text-center md:py-6 ${
                i % 2 === 1 ? "border-l border-parchment" : ""
              } ${i === 2 ? "md:border-l" : ""} ${i > 1 ? "border-t border-parchment md:border-t-0" : ""}`}
            >
              <span className="text-[10.5px] font-medium uppercase tracking-[0.22em]">{p.title}</span>
              <span className="text-xs text-ink-soft">{p.text}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Saved-for-later reminder (only for returning shoppers with favourites) */}
      <FavouritesReminder />

      {/* ————— Brand statement ————— */}
      <section className="mx-auto max-w-3xl px-6 py-16 text-center sm:py-24">
        <Ornament />
        <p className="mt-6 font-serif text-[1.45rem] italic leading-snug sm:text-[2.1rem]">
          Lingerie should feel as if it were made for you: soft against the skin, true to size,
          and delivered with complete discretion.
        </p>
        <Link href="/about" className="link-caps mt-8 text-ink">
          Our story
        </Link>
      </section>

      {/* ————— The collections (editorial mosaic) ————— */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 sm:pb-28">
        <SectionHeader
          eyebrow="Shop by category"
          title="The"
          accent="collections"
          intro="From everyday cotton to the bridal trousseau, every edit in sizes 30A to 44DD."
          link={{ href: "/shop", label: "Shop all" }}
        />
        <div className="grid auto-rows-[190px] grid-cols-2 gap-2 min-[420px]:auto-rows-[220px] sm:auto-rows-[280px] sm:gap-3 lg:auto-rows-[270px] lg:grid-cols-4">
          {mosaic.map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              className={`group relative block overflow-hidden bg-cream-dark ${tile.span}`}
            >
              <Image
                src={tile.image}
                alt=""
                fill
                sizes={tile.sizes}
                className={`object-cover transition duration-[1.4s] ease-out group-hover:scale-[1.05] ${tile.pos}`}
              />
              <span className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/15 to-transparent to-70%" />
              <span className="absolute inset-x-0 bottom-0 p-4 text-cream sm:p-6">
                <span className="block text-[9.5px] uppercase tracking-[0.28em] text-cream/80 sm:text-[10.5px]">
                  {tile.note}
                </span>
                <span className="mt-1 block font-serif text-2xl leading-tight sm:text-[2rem]">{tile.title}</span>
                <span className="mt-2 inline-block border-b border-cream/60 pb-0.5 text-[10px] uppercase tracking-[0.24em] transition group-hover:border-cream">
                  Discover
                </span>
              </span>
            </Link>
          ))}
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

      {/* ————— Bridal campaign ————— */}
      <section className="bg-cream-dark">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-2">
          <div className="relative aspect-[4/5] sm:aspect-[16/11] lg:aspect-auto lg:min-h-[760px]">
            <Image
              src="/editorial/bridal-campaign.jpg"
              alt="A bride in a sheer white robe beside her wedding gown"
              fill
              sizes="(max-width: 1024px) 100vw, 640px"
              className="object-cover object-[50%_25%]"
            />
          </div>
          <div className="flex flex-col justify-center px-5 py-16 sm:px-12 lg:px-16 lg:py-20">
            <p className="eyebrow">For the trousseau</p>
            <h2 className={`mt-4 ${displayTitle}`}>
              The bridal <em className="font-normal text-gold">edit</em>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-soft sm:text-[15px]">
              Lace sets, satin gown sets and robes for the most important days, each one gift-wrapped
              inside a plain parcel.
            </p>
            {bridal.length > 0 && (
              <div className="mt-9 grid grid-cols-2 gap-3 sm:gap-5">
                {bridal.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
            <Link href="/shop/bridal-lingerie" className="link-caps mt-9 self-start text-ink">
              Shop bridal lingerie
            </Link>
          </div>
        </div>
      </section>

      {/* ————— Shop the look (lookbook with product hotspots) ————— */}
      {looks.length > 0 && (
        <section>
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
            <SectionHeader
              eyebrow="The lookbook"
              title="Shop the"
              accent="look"
              intro="Tap the + on a photo to see the piece, its price and colour."
              link={{ href: "/shop/nightwear", label: "Shop nightwear" }}
            />
            <Lookbook looks={looks} />
          </div>
        </section>
      )}

      {/* ————— The fitting room (inline calculator) ————— */}
      <section className="border-y border-parchment bg-surface">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-[2fr_3fr]">
          <div className="relative hidden min-h-[600px] lg:block">
            <Image src="/editorial/lace-blush.jpg" alt="" fill sizes="500px" className="object-cover" />
          </div>
          <div className="px-4 py-16 sm:px-10 sm:py-20 lg:px-16">
            <p className="eyebrow">The fitting room</p>
            <h2 className={`mt-4 ${displayTitle}`}>
              Find your true size, <em className="font-normal text-gold">in a minute</em>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-soft sm:text-[15px]">
              Most women wear the wrong bra size. All you need is a measuring tape: measure under
              your bust and across the fullest part, and we&apos;ll suggest your size and the sister
              sizes to try.
            </p>
            <div className="mt-8">
              <BraSizeCalculator />
            </div>
            <Link href="/size-guide" className="link-caps mt-8 text-ink">
              How to measure, with size charts
            </Link>
          </div>
        </div>
      </section>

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

      {/* ————— The journal (guides) ————— */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader
          eyebrow="The journal"
          title="Fit & style"
          accent="notes"
          intro="Honest, simple guides to sizing, fabrics and care."
          link={{ href: "/guides", label: "All guides" }}
        />
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {journal.map((g) => (
            <Link key={g.slug} href={`/guides/${g.slug}`} className="group block">
              <span className="relative block aspect-[4/3] overflow-hidden bg-cream-dark">
                <Image
                  src={g.image}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                  className="object-cover transition duration-[1.4s] ease-out group-hover:scale-[1.04]"
                />
              </span>
              <span className="mt-5 block text-[10px] uppercase tracking-[0.28em] text-gold">Guide</span>
              <span className="mt-2 block font-serif text-xl leading-snug transition group-hover:text-gold sm:text-[1.4rem]">
                {g.title}
              </span>
              <span className="mt-2 block line-clamp-2 text-sm leading-relaxed text-ink-soft">{g.excerpt}</span>
              <span className="link-caps mt-4 text-ink">Read the guide</span>
            </Link>
          ))}
        </div>
      </section>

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
                <Link href="/shop/push-up-bras" className="text-gold underline underline-offset-2">push-up bras</Link> and{" "}
                <Link href="/shop/sports-bras" className="text-gold underline underline-offset-2">sports bras</Link> in band
                sizes 30 to 44 and cups A to DD.
              </p>
              <p>
                Complete your drawer with{" "}
                <Link href="/shop/panties" className="text-gold underline underline-offset-2">cotton panties and value packs</Link>,{" "}
                <Link href="/shop/bra-panty-sets" className="text-gold underline underline-offset-2">matching bra and panty sets</Link>,{" "}
                <Link href="/shop/nightwear" className="text-gold underline underline-offset-2">nighties and pyjama sets</Link>,{" "}
                <Link href="/shop/shapewear" className="text-gold underline underline-offset-2">tummy-control shapewear</Link> and{" "}
                <Link href="/shop/camisoles-slips" className="text-gold underline underline-offset-2">camisoles and slips</Link>{" "}
                for sheer lawn and chiffon. Getting married? Our{" "}
                <Link href="/shop/bridal-lingerie" className="text-gold underline underline-offset-2">bridal lingerie</Link>{" "}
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

      {/* Only renders for shoppers who have browsed products before */}
      <RecentlyViewed />
    </div>
  );
}
