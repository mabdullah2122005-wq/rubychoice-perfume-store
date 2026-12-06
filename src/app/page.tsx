import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import { guides } from "@/lib/guides";
import { cardSelect } from "@/lib/product-query";
import ProductCard, { type ProductCardData } from "@/components/ProductCard";
import StarRating from "@/components/StarRating";
import Carousel from "@/components/Carousel";
import RecentlyViewed from "@/components/RecentlyViewed";
import FavouritesReminder from "@/components/FavouritesReminder";
import BraSizeCalculator from "@/components/BraSizeCalculator";
import HeroSlider, { type HeroSlide } from "@/components/HeroSlider";
import MomentGuide, { type Moment } from "@/components/MomentGuide";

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

// "For every moment" guide: what to wear underneath for real-life occasions,
// each linking to the collection that solves it.
const moments: Moment[] = [
  {
    title: "Under sheer lawn",
    note: "Lawn, chiffon & net",
    image: photo("camisoles-stack"),
    advice:
      "Sheer summer fabrics show everything underneath. Wear a camisole or slip close to your skin tone with a smooth padded bra: both show through far less than white.",
    shop: { href: "/shop/camisoles-slips", label: "Shop camisoles & slips" },
    alsoTry: [{ href: "/shop/padded-bras", label: "Padded bras" }],
  },
  {
    title: "Long, warm days",
    note: "Work, college & home",
    image: photo("bralette-white-cotton"),
    advice:
      "For long days in the heat, nothing beats soft cotton that breathes. A non-padded or lightly lined cotton bra stays comfortable from morning to night.",
    shop: { href: "/shop/cotton-bras", label: "Shop cotton bras" },
    alsoTry: [
      { href: "/shop/non-padded-bras", label: "Non-padded bras" },
      { href: "/shop/panties", label: "Cotton panties" },
    ],
  },
  {
    title: "Weddings & dawats",
    note: "Mehndi to walima",
    image: photo("bralette-ruby-lace"),
    advice:
      "Heavy, fitted blouses need lift and a smooth line. A push-up bra shapes you under a choli, and tummy-control shapewear smooths everything under lehengas and sarees.",
    shop: { href: "/shop/push-up-bras", label: "Shop push-up bras" },
    alsoTry: [
      { href: "/shop/shapewear", label: "Shapewear" },
      { href: "/shop/bra-panty-sets", label: "Matching sets" },
    ],
  },
  {
    title: "Gym & morning walks",
    note: "Yoga, gym & sport",
    image: photo("bra-black-sports"),
    advice:
      "Choose a wire-free sports bra with a wide band and broad straps. It cuts bounce, stops chafing and wicks sweat away, from yoga to a brisk walk.",
    shop: { href: "/shop/sports-bras", label: "Shop sports bras" },
    alsoTry: [{ href: "/shop/cotton-bras", label: "Cotton bras" }],
  },
  {
    title: "Expecting & new mums",
    note: "Maternity & nursing",
    image: photo("bra-green-cotton"),
    advice:
      "Your size can change more than once. Soft, stretchy, wire-free bras with extra hook rows stay comfortable, and one-hand clips make nursing easier.",
    shop: { href: "/shop/maternity-nursing-bras", label: "Shop maternity bras" },
    alsoTry: [
      { href: "/shop/non-padded-bras", label: "Non-padded bras" },
      { href: "/shop/nightwear", label: "Nightwear" },
    ],
  },
  {
    title: "Fuller bust support",
    note: "Sizes up to 44DD",
    image: photo("bra-black-lace"),
    advice:
      "Real support comes from a firm band, broad cushioned straps and full-coverage cups. Many women find a smaller band with a bigger cup fits far better than their usual size.",
    shop: { href: "/shop/plus-size-lingerie", label: "Shop plus size" },
    alsoTry: [{ href: "/size-guide", label: "Bra size calculator" }],
  },
];

const momentsWhatsApp = `https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(
  "Assalam o Alaikum! Can you help me choose the right lingerie for an occasion?"
)}`;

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
    const [bestSellers, bridalAll, arrivalsAll, testimonials] = await Promise.all([
      getBestSellers(8),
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
    ]);
    // Keep the three product rows varied: each prefers pieces not shown above it.
    const seen = new Set(bestSellers.map((p) => p.id));
    const bridal = preferUnseen(bridalAll, seen, 2);
    bridal.forEach((p) => seen.add(p.id));
    const arrivals = preferUnseen(arrivalsAll, seen, 8);
    return { bestSellers, bridal, arrivals, testimonials };
  },
  ["home-data-v3"],
  { revalidate: 60, tags: ["catalog"] }
);

function Ornament({ className = "" }: { className?: string }) {
  return (
    <span className={`ornament ${className}`} aria-hidden="true">
      <span className="h-1.5 w-1.5 rotate-45 bg-current" />
    </span>
  );
}

function SectionHeader({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <div className="mx-auto mb-9 max-w-2xl text-center sm:mb-12">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 font-serif text-[1.85rem] leading-tight sm:text-[2.6rem]">{title}</h2>
      <Ornament className="mt-4" />
      {intro && <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-soft sm:text-[15px]">{intro}</p>}
    </div>
  );
}

export default async function HomePage() {
  const { bestSellers, bridal, arrivals, testimonials } = await getHomeData();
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
        <SectionHeader eyebrow="Shop by category" title="The Collections" />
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
            <SectionHeader eyebrow="Most loved" title="The Best Sellers" intro="The pieces our customers come back for, again and again." />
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
            <h2 className="mt-3 font-serif text-[2rem] leading-tight sm:text-[2.8rem]">The Bridal Edit</h2>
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

      {/* ————— For every moment (what to wear, by occasion) ————— */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <SectionHeader
          eyebrow="What to wear underneath"
          title="For Every Moment"
          intro="From sheer lawn to your mehndi night, here is what to wear underneath, and why. Choose a moment to see our picks."
        />
        <MomentGuide moments={moments} whatsappHref={momentsWhatsApp} />
      </section>

      {/* ————— The fitting room (inline calculator) ————— */}
      <section className="border-y border-parchment bg-surface">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-[2fr_3fr]">
          <div className="relative hidden min-h-[600px] lg:block">
            <Image src="/editorial/lace-blush.jpg" alt="" fill sizes="500px" className="object-cover" />
          </div>
          <div className="px-4 py-16 sm:px-10 sm:py-20 lg:px-16">
            <p className="eyebrow">The fitting room</p>
            <h2 className="mt-3 font-serif text-[2rem] leading-tight sm:text-[2.6rem]">
              Find your true size in a minute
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
              <p className="text-[10.5px] font-medium uppercase tracking-[0.36em] text-cream/85">Nightwear</p>
              <h2 className="mt-4 font-serif text-[2.4rem] leading-tight sm:text-6xl">
                <em className="font-normal">Evenings in satin</em>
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
          <SectionHeader eyebrow="Just arrived" title="New In" />
          <Carousel label="New arrivals" itemClassName={productItem}>
            {arrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </Carousel>
          <div className="mt-10 text-center">
            <Link href="/shop?sort=new" className="link-caps text-ink">
              View all new arrivals
            </Link>
          </div>
        </section>
      )}

      {/* ————— In their words ————— */}
      {testimonials.length > 0 && (
        <section className="bg-cream-dark">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
            <SectionHeader eyebrow="Word of mouth" title="In Their Words" />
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
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ————— The journal (guides) ————— */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
        <SectionHeader eyebrow="The journal" title="Fit & Style Notes" />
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
            <h2 className="mt-3 font-serif text-2xl leading-tight sm:text-[2rem]">
              Buy bras &amp; lingerie online in Pakistan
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
            <h2 className="font-serif text-2xl leading-tight sm:text-[2rem]">Frequently asked</h2>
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
