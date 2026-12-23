import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import { colorsFor, discountPercent } from "@/lib/catalog";
import { cardSelect } from "@/lib/product-query";
import { collectionsFor, pageFacts, pageFactsSelect } from "@/lib/collections";
import { CAMISOLES, homeRows } from "@/lib/home-picks";
import { emptyCollectionSlugs } from "@/lib/catalog-cache";
import { showStoreScore, storeRating, verifiedReviewIds } from "@/lib/reviews";
import VerifiedBadge from "@/components/VerifiedBadge";
import ProductCard, { type ProductCardData } from "@/components/ProductCard";
import StarRating from "@/components/StarRating";
import Carousel from "@/components/Carousel";
import PhotoMark from "@/components/PhotoMark";
import RecentlyViewed from "@/components/RecentlyViewed";
import FavouritesReminder from "@/components/FavouritesReminder";
import HeroSlider from "@/components/HeroSlider";
import { BANNER_SHAPE, CARD_BANNER_SHAPE, CampaignPhoto, CampaignText, type Campaign } from "@/components/Campaign";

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
    q: "Where can I buy ladies undergarments online in Pakistan?",
    a: `Right here. ${site.name} delivers bras, panties, nightwear and body shapers to every city in Pakistan, with Cash on Delivery and free delivery over ${formatPrice(site.freeShippingThresholdCents)}.`,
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
  { href: "/shop/non-padded-bras", label: "Non-padded bras" },
  { href: "/shop/cotton-bras", label: "Cotton bras" },
  { href: "/shop/wire-free-bras", label: "Wire-free bras" },
  { href: "/shop/push-up-bras", label: "Push-up bras" },
  { href: "/shop/t-shirt-bras", label: "T-shirt bras" },
  { href: "/shop/lace-bras", label: "Fancy & lace bras" },
  { href: "/shop/bralettes", label: "Bralettes" },
  { href: "/shop/sports-bras", label: "Sports bras" },
  { href: "/shop/front-open-bras", label: "Front-open bras" },
  { href: "/shop/plus-size-lingerie", label: "Big size bras" },
  { href: "/shop/beginner-bras", label: "First bras for girls" },
  { href: "/shop/panties", label: "Panties" },
  { href: "/shop/seamless-lingerie", label: "Seamless underwear" },
  { href: "/shop/nighties", label: "Nighties & gown sets" },
  { href: "/shop/pyjama-sets", label: "Night suits & pyjama sets" },
  { href: "/shop/satin-nightwear", label: "Silk & satin nightwear" },
  { href: "/shop/winter-night-suits", label: "Winter night suits" },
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

// Hero slider: the owner's campaign photos (public/hero/<name>-desktop.jpg and
// -phone.jpg) with real text on top. No prices, so nothing goes stale.
const heroSlides: Campaign[] = [
  {
    photo: "/hero/red-lace",
    alt: "Woman in our red cotton bra with a lace front",
    eyebrow: "Everyday bras",
    title: "Soft cotton,",
    accent: "pretty lace.",
    text: "Cool, wire-free comfort for every day.",
    cta: { href: "/shop/bras", label: "Shop bras" },
    tone: "ink",
  },
  {
    photo: "/hero/black-satin",
    alt: "Woman in our long black satin nightie with a lace neckline",
    eyebrow: "Satin nightwear",
    title: "Slip into",
    accent: "something softer.",
    text: "Satin nighties, robes and matching sets.",
    cta: { href: "/shop/nighties", label: "Shop nighties" },
    tone: "ink",
  },
  {
    photo: "/hero/leopard-mesh",
    alt: "Woman in our leopard print bra with sheer mesh at the top",
    eyebrow: "Bra & panty sets",
    title: "Made to match,",
    accent: "made to be noticed.",
    text: "Leopard and sheer mesh, panty included.",
    cta: { href: "/shop/bra-panty-sets", label: "Shop sets" },
    tone: "cream",
  },
  {
    photo: "/hero/ivory-comfort",
    alt: "Woman in our ivory seamless bralette with a cardigan and loose trousers",
    eyebrow: "Bralettes",
    title: "Comfort",
    accent: "comes first.",
    text: "Seamless bralettes: no wires, no hooks.",
    cta: { href: "/shop/bralettes", label: "Shop bralettes" },
    tone: "ink",
  },
];

// The banner under "New arrivals" (public/editorial/sports-desktop.jpg + -phone.jpg).
const sportsBanner: Campaign = {
  photo: "/editorial/sports",
  alt: "Woman in our grey front-zip sports bra in a bright room",
  eyebrow: "Sports bras",
  title: "Zip up,",
  accent: "move freely.",
  text: "Front-zip support that is easy on and easy off.",
  cta: { href: "/shop/sports-bras", label: "Shop sports bras" },
  tone: "ink",
};

// The leopard banner under the fancy bras, with the set's own product card on it
// (public/editorial/leopard-set-desktop.jpg + -phone.jpg).
const setBanner: Campaign = {
  photo: "/editorial/leopard-set",
  alt: "Woman in our leopard print bra with sheer mesh at the top",
  eyebrow: "Bra & panty set",
  title: "Wear your",
  accent: "wild side.",
  text: "Leopard and sheer mesh, with the panty to match.",
  cta: { href: "/shop/bra-panty-sets", label: "Shop sets" },
  tone: "cream",
};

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
/** Lingerie and new arrivals: four across on desktop. */
const productItem = "w-[41vw] sm:w-[30vw] md:w-[calc((100%-32px)/3)] lg:w-[calc((100%-48px)/4)]";
/** Rows beside a picture (pyjama sets, nightwear): two across, then three on wide screens. */
const besideItem = "w-[41vw] sm:w-[30vw] md:w-[calc((100%-32px)/3)] lg:w-[calc((100%-16px)/2)] xl:w-[calc((100%-32px)/3)]";

// Homepage data is cached (tag "catalog"): product saves, orders and reviews
// refresh it in the background (see src/lib/catalog-cache.ts).
const getHomeData = unstable_cache(
  async () => {
    const [products, inStock, sales, testimonials, rating] = await Promise.all([
      // Sold-out pieces only for the first layers row (see homeRows).
      db.product.findMany({ where: { published: true, OR: [{ stock: { gt: 0 } }, { category: CAMISOLES }] }, select: cardSelect }),
      db.product.findMany({ where: { published: true, stock: { gt: 0 } }, select: pageFactsSelect }),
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
    const inStockPages = [...new Set(inStock.flatMap((p) => collectionsFor(pageFacts(p)).map((c) => c.slug)))];
    return { ...homeRows(products, unitsSold), inStockPages, testimonials, rating, verifiedIds };
  },
  ["home-data-v14"],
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

/**
 * A campaign picture with its heading and button, and the pieces beside it
 * (below it on phones and tablets). With fewer than three pieces there is not
 * enough to fill the space, so the picture stands alone across the page.
 */
function PictureRow({
  eyebrow,
  title,
  accent,
  text,
  cta,
  secondLink,
  image,
  imageTall,
  imageWide,
  alt,
  position,
  sizes,
  products,
  pictureRight = false,
  claretButton = false,
  onWhite = false,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  text: string;
  cta: { href: string; label: string };
  /** A quieter text link under the words, for a row that covers two collections. */
  secondLink?: { href: string; label: string };
  image: string;
  /** For small laptops (1024-1279px), where the picture beside the row is narrow and tall. */
  imageTall?: string;
  /** For tablets (640-1023px), where the picture is wide and low. */
  imageWide?: string;
  alt: string;
  /** Tailwind object-position classes; `beside` is for the desktop picture next to the row. */
  position: { base: string; beside: string };
  sizes: string;
  products: ProductCardData[];
  /** Desktop: picture on the right, pieces on the left. */
  pictureRight?: boolean;
  /** Claret instead of black, for a picture with black clothes. */
  claretButton?: boolean;
  /** White page behind it, so two of these in a row don't run into each other. */
  onWhite?: boolean;
}) {
  if (products.length === 0) return null;
  const row = products.length >= 3;
  return (
    <section className={onWhite ? "bg-surface" : "bg-cream-dark"}>
      <div className="home-section">
        <div className={row ? "grid gap-5 lg:grid-cols-12 lg:gap-6" : ""}>
          <div
            data-photo
            className={`group relative overflow-hidden bg-blush ${
              row ? "aspect-square sm:aspect-[16/9] lg:col-span-5 lg:mb-2 lg:aspect-auto" : "aspect-square sm:aspect-[16/7]"
            } ${row && pictureRight ? "lg:order-last" : ""}`}
          >
            <Image
              src={image}
              alt={alt}
              fill
              sizes={row ? sizes : "(max-width: 640px) 180vw, (max-width: 1280px) 100vw, 1232px"}
              className={`object-cover ${position.base} transition duration-[1.2s] ease-out group-hover:scale-[1.02] ${row ? position.beside : ""} ${
                row && imageTall ? "lg:max-xl:hidden" : ""
              } ${imageWide ? (row ? "sm:max-lg:hidden" : "sm:hidden") : ""}`}
            />
            {row && imageTall && (
              <Image
                src={imageTall}
                alt={alt}
                fill
                sizes="500px"
                className="hidden object-cover object-bottom transition duration-[1.2s] ease-out group-hover:scale-[1.02] lg:max-xl:block"
              />
            )}
            {imageWide && (
              <Image
                src={imageWide}
                alt={alt}
                fill
                sizes="100vw"
                className={`hidden object-cover transition duration-[1.2s] ease-out group-hover:scale-[1.02] ${row ? "sm:max-lg:block" : "sm:block"}`}
              />
            )}
            <PhotoMark />
            <div className="absolute inset-0 flex flex-col items-start p-6 sm:p-10 lg:p-8 xl:p-10">
              <p className="eyebrow">{eyebrow}</p>
              <h2 className="section-title">
                {title}
                <br />
                <em className="font-normal text-gold">{accent}</em>
              </h2>
              <p className="mt-3 max-w-[9.5rem] text-[15px] leading-relaxed text-ink/80 sm:text-base">{text}</p>
              {secondLink && (
                <Link href={secondLink.href} className="link-caps z-10 mt-4">
                  {secondLink.label}
                </Link>
              )}
              {/* The button's ::after covers the picture, so all of it opens the collection. */}
              <Link
                href={cta.href}
                className={`${claretButton ? "btn-primary" : "btn-dark"} mt-auto px-6 after:absolute after:inset-0 after:content-[''] sm:px-8`}
              >
                {cta.label}
              </Link>
            </div>
          </div>
          {row && (
            <div className="min-w-0 lg:col-span-7">
              <Carousel label={eyebrow} itemClassName={besideItem}>
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </Carousel>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * A campaign photo with the piece the model wears as a normal product card in
 * the empty space on the left: under the words from 640px, beside them from
 * 1024px. The height follows the card, and on wide screens the photo.
 * Phones get the whole photo with the words and a button on its plain wall,
 * and the piece as one slim line under it, so nothing covers the model.
 */
function CardBanner({ campaign: { photo, alt, eyebrow, title, accent, text, cta }, product }: { campaign: Campaign; product: ProductCardData }) {
  const colours = colorsFor(product).filter((c) => c.name).length;
  const discount = discountPercent(product.priceCents, product.compareAtCents);
  return (
    <section data-photo className="relative overflow-hidden bg-[#96572e]">
      <Link
        href={cta.href}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block aspect-[1080/1720] sm:absolute sm:inset-0 sm:aspect-auto"
      >
        <CampaignPhoto photo={photo} alt={alt} shape={CARD_BANNER_SHAPE} />
        <PhotoMark />
      </Link>
      <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto flex max-w-7xl flex-col items-start gap-5 px-5 pt-8 text-cream sm:relative sm:px-6 sm:pb-8 sm:pt-10 lg:min-h-[min(44vw,1120px)] lg:flex-row lg:items-center lg:gap-10 lg:py-11 xl:gap-14">
        <div className="lg:w-[14.5rem] xl:w-[21rem]">
          <p className="eyebrow text-cream">{eyebrow}</p>
          <h2 className="mt-2.5 font-serif text-[length:min(8.6vw,2.25rem)] leading-[1.08] tracking-[-0.015em] lg:text-[length:clamp(2.25rem,3.6vw,3.5rem)]">
            {title}
            <br />
            <em className="font-normal text-champagne-soft">{accent}</em>
          </h2>
          <p className="mt-3 hidden text-balance text-base leading-relaxed lg:block xl:text-lg">{text}</p>
          <Link href={cta.href} className="btn-light pointer-events-auto mt-6 min-h-11 sm:hidden lg:inline-flex">
            {cta.label}
          </Link>
        </div>
        <div className="pointer-events-auto hidden rounded-[3px] bg-cream p-2.5 text-ink shadow-[0_18px_40px_-18px_rgba(40,18,6,0.6)] sm:block sm:w-[15rem] lg:w-60 xl:w-[17.5rem] xl:p-3 min-[106rem]:w-80">
          <ProductCard product={product} />
        </div>
      </div>

      {/* Phones: the piece in the picture, as one line under it */}
      <Link
        href={`/product/${product.slug}`}
        className="group relative mx-3 my-3 flex items-center gap-3.5 rounded-[3px] bg-cream p-2 pr-3 text-ink shadow-[0_14px_30px_-16px_rgba(40,18,6,0.7)] sm:hidden"
      >
        <span data-photo className="relative aspect-[4/5] w-[4.5rem] shrink-0 overflow-hidden bg-cream-dark">
          <Image src={product.image} alt="" fill sizes="72px" className="object-cover" />
          <PhotoMark />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[9.5px] uppercase tracking-[0.22em] text-ink-soft">In the picture</span>
          <span className="mt-1 line-clamp-2 font-serif text-[15px] leading-snug">{product.name}</span>
          <span className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[14px] tracking-wide">
            {formatPrice(product.priceCents)}
            {discount > 0 && <s className="text-[11px] text-ink-soft">{formatPrice(product.compareAtCents!)}</s>}
            {colours > 1 && <span className="text-[11px] tracking-normal text-ink-soft">· {colours} colours</span>}
          </span>
        </span>
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/20 transition group-active:bg-ink group-active:text-cream"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </Link>
    </section>
  );
}

export default async function HomePage() {
  const [{ newArrivals, pyjamas, lingerie, nightwear, fancyBras, bannerSet, firstLayers, bestSellers, inStockPages, testimonials, rating, verifiedIds }, empty] = await Promise.all([
    getHomeData(),
    emptyCollectionSlugs(),
  ]);
  const shownCategories = categories.filter((c) => inStockPages.includes(c.href.replace("/shop/", "")));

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
          <div className="mt-6 flex justify-center">
            <Link href="/shop" className="link-caps text-ink">
              Shop all
            </Link>
          </div>
        </section>
      )}

      {/* ————— Pyjama sets: picture on the right, the other way round from "Evenings in satin" ————— */}
      <PictureRow
        eyebrow="Pyjama sets"
        title="Cosy"
        accent="nights in"
        text="Soft cotton, jersey and satin."
        cta={{ href: "/shop/pyjama-sets", label: "Shop pyjama sets" }}
        image="/editorial/pyjama-nights.jpg"
        alt="Woman in our grey printed jersey pyjama set in a bedroom"
        position={{ base: "object-[61%_50%]", beside: "lg:object-[68%_50%] xl:object-[57%_50%]" }}
        sizes="(max-width: 640px) 180vw, (max-width: 1024px) 100vw, 900px"
        products={pyjamas}
        pictureRight
      />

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

      {/* ————— The other nightwear: robes, gowns and nighties ————— */}
      <PictureRow
        eyebrow="Nightwear"
        title="Evenings"
        accent="in satin"
        text="Robes, gowns and matching sets."
        cta={{ href: "/shop/nightwear", label: "Shop nightwear" }}
        image="/editorial/satin-set.jpg"
        imageTall="/editorial/satin-set-tall.jpg"
        alt="Our black satin 4-piece night set: one woman in the robe over the long nightie, one in the cami and shorts"
        position={{ base: "object-[100%_100%] sm:object-[100%_4%]", beside: "lg:object-[100%_50%]" }}
        sizes="(max-width: 1024px) 100vw, 520px"
        products={nightwear}
        claretButton
      />

      {/* ————— New arrivals: the newest pieces of any kind (lib/home-picks.ts) ————— */}
      {newArrivals.length > 0 && (
        <section className="home-section">
          <SectionHeader eyebrow="Just in" title="New" accent="arrivals" link={{ href: "/shop?sort=new", label: "Shop new" }} />
          <Carousel label="New arrivals" itemClassName={productItem}>
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </Carousel>
        </section>
      )}

      {/* ————— Sports banner, left out while no sports bra is in stock ————— */}
      {inStockPages.includes(sportsBanner.cta.href.replace("/shop/", "")) && (
        <section data-photo className="relative aspect-[1080/1500] w-full overflow-hidden bg-cream-dark sm:aspect-[2400/900] sm:max-h-[820px]">
          <Link href={sportsBanner.cta.href} tabIndex={-1} className="absolute inset-0 block">
            <CampaignPhoto photo={sportsBanner.photo} alt={sportsBanner.alt} shape={BANNER_SHAPE} />
            <PhotoMark />
          </Link>
          <CampaignText campaign={sportsBanner} />
        </section>
      )}

      {/* ————— Fancy bras: lace (lib/home-picks.ts) ————— */}
      <PictureRow
        eyebrow="Fancy bras"
        title="Pretty"
        accent="in lace"
        text="Soft lace and little bows."
        cta={{ href: "/shop/lace-bras", label: "Shop lace bras" }}
        image="/editorial/lace-bras.jpg"
        imageTall="/editorial/lace-bras-tall.jpg"
        imageWide="/editorial/lace-bras-wide.jpg"
        alt="Our lace bras: the red longline bralette with sparkly straps, with a black and a pink lace bra"
        position={{ base: "object-[100%_50%]", beside: "lg:object-[100%_50%]" }}
        sizes="(max-width: 1024px) 100vw, 520px"
        products={fancyBras}
        onWhite
      />

      {/* ————— Leopard banner with the set's product card, left out while the set is sold out ————— */}
      {bannerSet && <CardBanner campaign={setBanner} product={bannerSet} />}

      {/* ————— First layers: first bras for teens, camisoles and slips. Pictures of
          the pieces only, never a model, as some of these are made for girls ————— */}
      <PictureRow
        eyebrow="First layers"
        title="Gentle"
        accent="basics"
        text="Cotton first bras for teens, and camisoles to layer."
        cta={{ href: "/shop/beginner-bras", label: "Shop first bras" }}
        secondLink={{ href: "/shop/camisoles-slips", label: "Camisoles" }}
        image="/editorial/first-layers.jpg"
        imageTall="/editorial/first-layers-tall.jpg"
        imageWide="/editorial/first-layers-wide.jpg"
        alt="Our white cotton camisole, pink cotton crop bra and grey beginner bra with lilac trim"
        position={{ base: "object-[100%_50%]", beside: "lg:object-[100%_50%]" }}
        sizes="(max-width: 1024px) 100vw, 520px"
        products={firstLayers}
        pictureRight
      />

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
              Undergarments &amp; nightwear online <em className="font-normal text-gold">in Pakistan</em>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              {site.name} is an online store for ladies undergarments, inner wear and nightwear, for women in
              Pakistan who want pieces that fit properly without the awkwardness of a crowded bazaar. Every bra
              is listed with its band and cup sizes. We deliver to Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar,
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
