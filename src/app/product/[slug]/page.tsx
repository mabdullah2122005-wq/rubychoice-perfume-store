import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { site } from "@/lib/site";
import { formatPrice, formatDate } from "@/lib/format";
import { colorSoldOut, colorsFor, featureList, parseColors, sizesFor, soldOutSet, tagLabel, tagsFor } from "@/lib/catalog";
import { chartKind } from "@/lib/size-charts";
import { collectionForCategory } from "@/lib/collections";
import { cardSelect } from "@/lib/product-query";
import ProductPurchase from "@/components/ProductPurchase";
import ProductCard from "@/components/ProductCard";
import ReviewForm from "@/components/ReviewForm";
import StoreReviews from "@/components/StoreReviews";
import VerifiedBadge from "@/components/VerifiedBadge";
import { storeRating, verifiedReviewIds } from "@/lib/reviews";
import StarRating from "@/components/StarRating";
import RecentlyViewed, { RecentlyViewedTracker } from "@/components/RecentlyViewed";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await db.product.findUnique({
    where: { slug },
    select: {
      name: true,
      tagline: true,
      published: true,
      category: true,
      style: true,
      fabric: true,
      priceCents: true,
      image: true,
      colors: true,
      sizeOptions: true,
    },
  });
  if (!product || !product.published) return { title: "Not found", robots: { index: false } };

  // "Ruby Lace Push-Up Bra — Price in Pakistan" matches how shoppers search.
  const title = `${product.name} — Price in Pakistan`;
  const sizes = sizesFor(product);
  const colors = parseColors(product.colors).map((c) => c.name);
  const sizeText = sizes.length > 1 ? ` Sizes ${sizes[0]}–${sizes[sizes.length - 1]}.` : "";
  const colorText = colors.length > 1 ? ` ${colors.length} colours.` : "";
  const description = `${product.tagline}. ${formatPrice(product.priceCents)}.${sizeText}${colorText} Discreet packaging & Cash on Delivery across Pakistan.`.slice(0, 300);
  const url = `/product/${slug}`;

  return {
    title,
    description,
    keywords: [
      product.name,
      `${product.name} price in Pakistan`,
      `${product.style} Pakistan`,
      `${product.category.toLowerCase()} online Pakistan`,
      site.name,
    ],
    alternates: { canonical: url },
    openGraph: {
      siteName: site.name,
      type: "website",
      locale: "en_PK",
      url,
      title,
      description,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const product = await db.product.findUnique({
    where: { slug },
    include: { reviews: { orderBy: { createdAt: "desc" }, take: 20 } },
  });
  if (!product || !product.published) notFound();

  const user = await getCurrentUser();
  // "Complete the look": same category first, then anything sharing a tag.
  const [related, storeReviewRows, rating] = await Promise.all([
    db.product.findMany({
      where: { published: true, id: { not: product.id }, category: product.category },
      take: 4,
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: cardSelect,
    }),
    // "Loved by our customers": recent 4★+ reviews of other products.
    db.review.findMany({
      where: { rating: { gte: 4 }, productId: { not: product.id }, product: { published: true } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { product: { select: { slug: true, name: true, image: true } } },
    }),
    storeRating(),
  ]);
  const verified = await verifiedReviewIds([...product.reviews, ...storeReviewRows]);

  const colors = colorsFor(product).filter((c) => c.name);
  const sizes = sizesFor(product);
  const soldOut = [...soldOutSet(product.soldOut)];
  const outSet = new Set(soldOut);
  const inStock =
    product.stock > 0 && (colors.length ? colors.map((c) => c.name) : [""]).some((c) => !colorSoldOut(sizes, outSet, c));
  const tags = tagsFor(product);
  const features = featureList(product.features);
  const care = featureList(product.care);
  const categoryPage = collectionForCategory(product.category);

  const ownReview = user ? (product.reviews.find((r) => r.userId === user.id) ?? null) : null;
  const avgRating =
    product.reviews.length > 0
      ? product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length
      : null;

  // Product rich-result markup (price, stock, rating, delivery, returns) +
  // breadcrumb trail.
  const productUrl = `${site.url}/product/${product.slug}`;
  const priceValidUntil = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: product.name,
        description: product.description.split("\n")[0] || product.tagline,
        image: (colors.length ? colors.map((c) => c.image) : [product.image]).map((i) => `${site.url}${i}`),
        url: productUrl,
        sku: product.slug,
        category: `Apparel & Accessories > Clothing > Underwear & Socks > ${product.category}`,
        brand: { "@type": "Brand", name: site.name },
        audience: { "@type": "PeopleAudience", suggestedGender: "female" },
        ...(product.fabric ? { material: product.fabric } : {}),
        ...(colors.length ? { color: colors.map((c) => c.name).join(", ") } : {}),
        ...(sizes.length ? { size: sizes.join(", ") } : {}),
        offers: {
          "@type": "Offer",
          url: productUrl,
          priceCurrency: "PKR",
          price: (product.priceCents / 100).toFixed(2),
          priceValidUntil,
          availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@id": `${site.url}/#organization` },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: {
              "@type": "MonetaryAmount",
              value: (product.priceCents >= site.freeShippingThresholdCents ? 0 : site.shippingFlatCents / 100).toFixed(2),
              currency: "PKR",
            },
            shippingDestination: { "@type": "DefinedRegion", addressCountry: "PK" },
            deliveryTime: {
              "@type": "ShippingDeliveryTime",
              handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
              transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 4, unitCode: "DAY" },
            },
          },
          hasMerchantReturnPolicy: {
            "@type": "MerchantReturnPolicy",
            applicableCountry: "PK",
            returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
            merchantReturnDays: site.exchangeDays,
          },
        },
        ...(avgRating !== null
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: Number(avgRating.toFixed(1)),
                reviewCount: product.reviews.length,
              },
              review: product.reviews.slice(0, 5).map((r) => ({
                "@type": "Review",
                reviewRating: { "@type": "Rating", ratingValue: r.rating },
                author: { "@type": "Person", name: r.authorName || "Customer" },
                name: r.title,
                reviewBody: r.body,
                datePublished: r.createdAt.toISOString().slice(0, 10),
              })),
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          { "@type": "ListItem", position: 2, name: "Shop", item: `${site.url}/shop` },
          ...(categoryPage
            ? [{ "@type": "ListItem", position: 3, name: categoryPage.label, item: `${site.url}/shop/${categoryPage.slug}` }]
            : []),
          { "@type": "ListItem", position: categoryPage ? 4 : 3, name: product.name, item: productUrl },
        ],
      },
    ],
  };

  const header = (
    <>
      <div className="flex flex-wrap gap-2">
        {product.style && <span className="chip">{product.style}</span>}
        {tags.slice(0, 3).map((t) => (
          <span key={t} className="chip">{tagLabel(t)}</span>
        ))}
      </div>
      <h1 className="mt-3 font-serif text-3xl leading-tight sm:text-4xl">{product.name}</h1>
      <p className="mt-1.5 text-ink-soft">{product.tagline}</p>
      {avgRating !== null && (
        <a href="#reviews" className="mt-2 flex items-center gap-2 text-sm text-ink-soft hover:text-ink">
          <StarRating value={avgRating} />
          <span>
            {avgRating.toFixed(1)} · {product.reviews.length} review{product.reviews.length === 1 ? "" : "s"}
          </span>
        </a>
      )}
    </>
  );

  const color = typeof sp.color === "string" ? sp.color : undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pb-12 md:pt-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <nav className="mb-5 text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-gold">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/shop" className="hover:text-gold">Shop</Link>
        {categoryPage && (
          <>
            <span className="mx-2">/</span>
            <Link href={`/shop/${categoryPage.slug}`} className="hover:text-gold">{categoryPage.label}</Link>
          </>
        )}
        <span className="mx-2">/</span>
        <span className="text-ink">{product.name}</span>
      </nav>

      <ProductPurchase
        initialColor={color}
        header={header}
        product={{
          id: product.id,
          slug: product.slug,
          name: product.name,
          image: product.image,
          stock: product.stock,
          priceCents: product.priceCents,
          compareAtCents: product.compareAtCents,
          colors,
          images: colors.length ? [] : colorsFor(product)[0].images,
          sizes,
          soldOut,
          chart: chartKind(sizes),
        }}
      >
        <div className="mt-8 divide-y divide-parchment border-y border-parchment">
          <details open className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
              Description <span className="text-ink-soft transition group-open:rotate-45">+</span>
            </summary>
            <div className="prose-brand mt-3 text-sm leading-relaxed text-ink-soft">
              {product.description.split("\n").map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </details>
          {features.length > 0 && (
            <details open className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
                Features <span className="text-ink-soft transition group-open:rotate-45">+</span>
              </summary>
              <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
                {features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-gold" aria-hidden="true">✓</span>
                    {f}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {(product.fabric || care.length > 0) && (
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
                Fabric &amp; care <span className="text-ink-soft transition group-open:rotate-45">+</span>
              </summary>
              {product.fabric && <p className="mt-3 text-sm text-ink-soft">{product.fabric}</p>}
              {care.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-soft">
                  {care.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              )}
            </details>
          )}
          <details className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
              Delivery &amp; exchanges <span className="text-ink-soft transition group-open:rotate-45">+</span>
            </summary>
            <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
              <li>{site.deliveryNote}, with no product names on the outside.</li>
              <li>Pay in cash when it arrives, or prepay for free delivery.</li>
              <li>
                Wrong size? Exchange unworn items with tags within {site.exchangeDays} days.{" "}
                <Link href="/returns" className="text-gold-dark underline">Exchange policy</Link>
              </li>
            </ul>
          </details>
        </div>
      </ProductPurchase>

      {/* Reviews: the list appears once a customer leaves one; the form is
          always available (no account required). */}
      <section id="reviews" className="mt-16 scroll-mt-32 border-t border-parchment pt-10">
        <h2 className="font-serif text-3xl">
          {product.reviews.length > 0 ? `Reviews (${product.reviews.length})` : "Be the first to review"}
        </h2>
        {avgRating !== null && (
          <div className="mt-2 flex items-center gap-2 text-sm text-ink-soft">
            <StarRating value={avgRating} />
            <span>
              {avgRating.toFixed(1)} out of 5 · {product.reviews.length} review
              {product.reviews.length === 1 ? "" : "s"}
            </span>
          </div>
        )}
        <div className={`mt-6 grid gap-10 ${product.reviews.length > 0 ? "md:grid-cols-2" : ""}`}>
          {product.reviews.length > 0 && (
            <div className="space-y-6">
              {product.reviews.map((review) => (
                <article key={review.id} className="card-panel p-4">
                  <div className="flex items-center justify-between">
                    <StarRating value={review.rating} />
                    <span className="text-xs text-ink-soft">{formatDate(review.createdAt)}</span>
                  </div>
                  <h3 className="mt-2 font-medium">{review.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">{review.body}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs uppercase tracking-wider text-gold-dark">
                    {review.authorName}
                    {verified.has(review.id) && <VerifiedBadge />}
                  </p>
                </article>
              ))}
            </div>
          )}
          <div>
            <ReviewForm
              slug={product.slug}
              loggedIn={Boolean(user)}
              existing={
                ownReview ? { rating: ownReview.rating, title: ownReview.title, body: ownReview.body } : null
              }
            />
          </div>
        </div>
      </section>

      <StoreReviews
        average={rating.average}
        count={rating.count}
        reviews={storeReviewRows.map((r) => ({
          id: r.id,
          rating: r.rating,
          title: r.title,
          body: r.body,
          authorName: r.authorName,
          verified: verified.has(r.id),
          product: r.product,
        }))}
      />

      {related.length > 0 && (
        <section className="mt-16 border-t border-parchment pt-10">
          <div className="flex items-end justify-between gap-3">
            <h2 className="font-serif text-3xl">You may also like</h2>
            {categoryPage && (
              <Link href={`/shop/${categoryPage.slug}`} className="nav-link text-sm text-gold">
                All {categoryPage.label.toLowerCase()} →
              </Link>
            )}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <RecentlyViewedTracker
        item={{ slug: product.slug, name: product.name, image: product.image, priceCents: product.priceCents }}
      />
      <RecentlyViewed excludeSlug={product.slug} />
    </div>
  );
}
