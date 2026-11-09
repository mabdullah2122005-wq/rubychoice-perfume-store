import { Suspense } from "react";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import ShopFilters from "@/components/ShopFilters";
import InfiniteProductGrid from "@/components/InfiniteProductGrid";

const PAGE_SIZE = 12;

type SearchParams = Record<string, string | string[] | undefined>;

function str(v: string | string[] | undefined): string {
  return typeof v === "string" ? v.slice(0, 100) : "";
}

type Landing = {
  /** Canonical URL path + query for this landing page. */
  path: string;
  title: string;
  h1: string;
  description: string;
  intro: string;
};

const shopAll: Landing = {
  path: "/shop",
  title: "Shop Perfumes & Attars Online in Pakistan",
  h1: "All fragrances",
  description: `Shop every ${site.name} perfume and attar: long-lasting eaux de parfum, impression fragrances and pure attar oils for men and women. Cash on Delivery across Pakistan.`,
  intro:
    "Long-lasting eaux de parfum, impressions of the world's best-loved fragrances and pure attar oils, delivered anywhere in Pakistan with Cash on Delivery.",
};

/**
 * Each single-filter view of the shop doubles as a landing page for one
 * search phrase ("attar in Pakistan", "perfume for men"…). Returns null for
 * combinations (search, sort, several filters) which shouldn't be indexed.
 */
function landingFor(params: SearchParams): Landing | null {
  const q = str(params.q);
  const sort = str(params.sort);
  const family = str(params.family);
  const gender = str(params.gender);
  const type = str(params.type);
  const set = [family, gender, type].filter(Boolean);
  if (q || (sort && sort !== "new") || set.length > 1) return null;
  if (set.length === 0) return shopAll;

  if (type === "Attar Oil") {
    return {
      path: "/shop?type=Attar+Oil",
      title: "Attars in Pakistan — Pure Alcohol-Free Attar Oils",
      h1: "Attars: pure perfume oils",
      description: `Buy pure, alcohol-free attar oils online in Pakistan. Oud, rose, mitti and musk attars with long-lasting projection. Cash on Delivery from ${site.name}.`,
      intro:
        "Concentrated, alcohol-free perfume oils in the subcontinent tradition: oud, rose, mitti and musk. A few drops last for hours, and they're ideal for Jummah, Eid and everyday wear.",
    };
  }
  if (type === "Eau de Parfum") {
    return {
      path: "/shop?type=Eau+de+Parfum",
      title: "Long-Lasting Perfumes in Pakistan — Eau de Parfum",
      h1: "Perfumes: eau de parfum",
      description: `Long-lasting eau de parfum sprays in Pakistan, including impression perfumes of iconic fragrances and ${site.name} signature scents. Free delivery over Rs 5,000.`,
      intro:
        "High-concentration eaux de parfum built to last all day, from faithful impressions of iconic designer fragrances to our own signature compositions.",
    };
  }
  if (gender === "Men" || gender === "Women" || gender === "Unisex") {
    const who = gender === "Men" ? "Men" : gender === "Women" ? "Women" : "Everyone";
    const titleWho = gender === "Unisex" ? "Unisex Perfumes" : `Perfumes for ${who}`;
    return {
      path: `/shop?gender=${gender}`,
      title: `${titleWho} in Pakistan — Long-Lasting Scents`,
      h1: gender === "Unisex" ? "Unisex fragrances" : `Fragrances for ${who.toLowerCase()}`,
      description: `Shop long-lasting ${titleWho.toLowerCase()} and attars online in Pakistan at ${site.name}. Impression and signature scents, Cash on Delivery nationwide.`,
      intro:
        gender === "Men"
          ? "Bold oud, woody, fresh and spicy perfumes and attars for men, made to last from morning to night."
          : gender === "Women"
            ? "Floral, sweet, powdery and musky perfumes and attars for women. Elegant, long-lasting and perfect for gifting."
            : "Scents made to be shared, worn by anyone and right for any occasion.",
    };
  }
  if (family && (site.scentFamilies as readonly string[]).includes(family)) {
    return {
      path: `/shop?family=${family}`,
      title: `${family} Perfumes & Attars in Pakistan`,
      h1: `${family} fragrances`,
      description: `Discover ${family.toLowerCase()} perfumes and attars at ${site.name}. Long-lasting ${family.toLowerCase()} scents for men and women, delivered across Pakistan with Cash on Delivery.`,
      intro: `Our ${family.toLowerCase()} compositions, as eaux de parfum and attar oils.`,
    };
  }
  return null;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const landing = landingFor(await searchParams);
  if (!landing) {
    // Search results / sorted / multi-filter views: crawlable links, but kept
    // out of the index and pointed at the main shop page.
    return {
      title: shopAll.title,
      description: shopAll.description,
      alternates: { canonical: "/shop" },
      robots: { index: false, follow: true },
    };
  }
  return {
    title: landing.title,
    description: landing.description,
    alternates: { canonical: landing.path },
    openGraph: {
      siteName: site.name,
      type: "website",
      locale: "en_PK",
      url: landing.path,
      title: landing.title,
      description: landing.description,
      images: [{ url: "/hero.jpg", alt: `${site.name} perfumes and attars` }],
    },
  };
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const landing = landingFor(params);
  const q = str(params.q);
  const family = str(params.family);
  const gender = str(params.gender);
  const type = str(params.type);
  const sort = str(params.sort) || "new";

  const where: Prisma.ProductWhereInput = { published: true };
  if (family && (site.scentFamilies as readonly string[]).includes(family)) {
    where.scentFamily = family;
  }
  if (gender && (site.genders as readonly string[]).includes(gender)) {
    where.gender = gender;
  }
  if (type && (site.productTypes as readonly string[]).includes(type)) {
    where.productType = type;
  }
  if (q) {
    // mode: "insensitive" — Postgres LIKE is case-sensitive by default.
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { tagline: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { notesTop: { contains: q, mode: "insensitive" } },
      { notesHeart: { contains: q, mode: "insensitive" } },
      { notesBase: { contains: q, mode: "insensitive" } },
    ];
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "price-asc"
      ? { priceCents: "asc" }
      : sort === "price-desc"
        ? { priceCents: "desc" }
        : sort === "name"
          ? { name: "asc" }
          : { createdAt: "desc" };

  const [products, total] = await Promise.all([
    db.product.findMany({
      where,
      orderBy,
      take: PAGE_SIZE,
      include: { reviews: { select: { rating: true } } },
    }),
    db.product.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Lean, serializable card data for the client grid (it appends the next
  // pages itself from /api/products).
  const cards = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    productType: p.productType,
    scentFamily: p.scentFamily,
    notesTop: p.notesTop,
    priceCents: p.priceCents,
    compareAtCents: p.compareAtCents,
    sizeMl: p.sizeMl,
    sizes: p.sizes,
    stock: p.stock,
    image: p.image,
    reviews: p.reviews,
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">The collection</p>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl">
          {landing
            ? landing.h1
            : type === "Attar Oil"
              ? "Attars: concentrated oils"
              : family
                ? `${family} fragrances`
                : "All fragrances"}
        </h1>
        {landing && !q && (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
            {landing.intro}
          </p>
        )}
        <p className="mt-2 text-sm text-ink-soft">
          {total} composition{total === 1 ? "" : "s"}
          {q ? ` matching “${q}”` : ""}
        </p>
      </div>

      <Suspense>
        <ShopFilters />
      </Suspense>

      {cards.length === 0 ? (
        <div className="py-24 text-center">
          <p className="font-serif text-2xl">Nothing matches that search.</p>
          <p className="mt-2 text-sm text-ink-soft">
            Try a different note, or{" "}
            <Link href="/shop" className="text-gold-dark underline">
              browse everything
            </Link>
            .
          </p>
        </div>
      ) : (
        <InfiniteProductGrid
          // Remount (and reset paging) whenever the filters change.
          key={`${q}|${family}|${gender}|${type}|${sort}`}
          initial={cards}
          total={total}
          totalPages={totalPages}
          filters={{ q, family, gender, type, sort }}
        />
      )}
    </div>
  );
}
