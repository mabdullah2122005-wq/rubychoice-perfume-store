import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { seoTitle, site } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import { collections, describeSizes, fillFacts, isNarrow, shopAll, type Collection, type CollectionFacts } from "@/lib/collections";
import { getGuide, guides } from "@/lib/guides";
import { emptyCollectionSlugs, getShopPage } from "@/lib/catalog-cache";
import ShopFilters, { ShopFiltersPlaceholder } from "./ShopFilters";
import ShopResults from "./ShopResults";
import PriceList from "./PriceList";

/** Guides linked from /shop itself; a collection page links the ones about it. */
const SHOP_GUIDES = ["ladies-undergarments-guide", "types-of-bras", "bra-price-in-pakistan", "how-to-measure-bra-size"];

/** Live facts for a page's copy: lowest price and the sizes it stocks. */
function factsFor(page: { priceFrom: number | null; copySizes: string[] }): CollectionFacts {
  return {
    from: page.priceFrom != null ? formatPrice(page.priceFrom) : null,
    sizes: page.copySizes.length ? describeSizes(page.copySizes) : null,
  };
}

/**
 * Filtered / sorted / searched views share the page's URL plus a query
 * string, and the canonical tag always points at the plain page, so search
 * engines index one copy. A collection with nothing in it yet is kept out of
 * the index (an empty page would count as thin content).
 */
export async function shopMetadata(collection: Collection | undefined): Promise<Metadata> {
  const path = collection ? `/shop/${collection.slug}` : "/shop";
  const { title, description: text } = collection ?? shopAll;
  const page = await getShopPage(collection?.slug ?? null);
  let description = text;
  // "From Rs 790." is what shoppers compare on in the results page.
  const from = factsFor(page).from;
  if (from && description.length + from.length + 7 <= 160) description += ` From ${from}.`;
  const image = page.products[0]?.image;
  return {
    title: seoTitle(title),
    description,
    alternates: { canonical: path },
    ...(page.total === 0 ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      siteName: site.name,
      type: "website",
      locale: "en_PK",
      url: path,
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function ShopView({ collection }: { collection?: Collection }) {
  const [page, emptySlugs] = await Promise.all([getShopPage(collection?.slug ?? null), emptyCollectionSlugs()]);
  const { products, total, sizes } = page;
  const facts = factsFor(page);
  const empty = new Set(emptySlugs);
  const path = collection ? `/shop/${collection.slug}` : "/shop";
  // /shop has its own copy, like every collection page.
  const copy = collection ?? shopAll;
  const h1 = copy.h1;

  const fill = (texts: string[]) => texts.map((t) => fillFacts(t, facts)).filter((t): t is string => t !== null);
  const body = fill(copy.body);
  const faqs = copy.faqs.flatMap((f) => {
    const a = fillFacts(f.a, facts);
    return a ? [{ ...f, a }] : [];
  });

  const categoryLinks = collections.filter((c) => !isNarrow(c) && (!empty.has(c.slug) || c.slug === collection?.slug));
  // Narrower pages: on a category page the ones inside that category plus
  // the cross-category ones (bridal, seamless, plus size…); on /shop all of
  // them. Empty pages are left out (they're noindex). The first-bra page is
  // for girls, so it doesn't point to bridal, push-up or fancy pieces.
  const category = collection?.filter.category;
  const moreLinks = collections.filter(
    (c) =>
      isNarrow(c) &&
      !empty.has(c.slug) &&
      !(collection?.filter.tag === "teen" && (c.filter.tag === "bridal" || c.filter.tag === "lace" || c.filter.style === "Push-Up Bra")) &&
      (!category || !c.filter.category || c.filter.category === category)
  );
  const relatedGuides = collection
    ? guides.filter((g) => g.related.includes(collection.slug)).slice(0, 5)
    : SHOP_GUIDES.flatMap((slug) => getGuide(slug) ?? []);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          { "@type": "ListItem", position: 2, name: "Shop", item: `${site.url}/shop` },
          ...(collection
            ? [{ "@type": "ListItem", position: 3, name: collection.label, item: `${site.url}${path}` }]
            : []),
        ],
      },
      {
        "@type": "CollectionPage",
        name: h1,
        url: `${site.url}${path}`,
        description: copy.description,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: total,
          itemListElement: products.map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: `${site.url}/product/${p.slug}`,
            name: p.name,
          })),
        },
      },
      ...(faqs.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: faqs.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ]
        : []),
    ],
  };

  const chip = (active: boolean) =>
    `shrink-0 rounded-[2px] border px-4 py-1.5 text-sm transition ${
      active ? "border-gold bg-gold text-white" : "border-parchment bg-surface hover:border-gold/50 hover:text-gold-dark"
    }`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <nav className="text-xs text-ink-soft" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-gold">Home</Link>
        <span className="mx-2">/</span>
        {collection ? (
          <>
            <Link href="/shop" className="hover:text-gold">Shop</Link>
            <span className="mx-2">/</span>
            <span className="text-ink">{collection.label}</span>
          </>
        ) : (
          <span className="text-ink">Shop</span>
        )}
      </nav>

      <header className="mt-3 mb-5">
        <h1 className="font-serif text-3xl sm:text-4xl">{h1}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">{copy.intro}</p>
        {total > 0 && facts.from && (
          <p className="mt-2 text-xs uppercase tracking-[0.14em] text-ink-soft">
            {total} {total === 1 ? "style" : "styles"} <span aria-hidden="true">·</span> from {facts.from}{" "}
            <span aria-hidden="true">·</span> Cash on Delivery
          </p>
        )}
      </header>

      {/* Category navigation (crawlable links to every landing page) */}
      <nav aria-label="Categories" className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href="/shop" className={chip(!collection)}>All</Link>
        {categoryLinks.map((c) => (
          <Link key={c.slug} href={`/shop/${c.slug}`} className={chip(collection?.slug === c.slug)}>
            {c.label}
          </Link>
        ))}
      </nav>
      {moreLinks.length > 0 && (
        <nav aria-label="Popular collections" className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {moreLinks.map((c) => (
            <Link
              key={c.slug}
              href={`/shop/${c.slug}`}
              className={`shrink-0 rounded-[2px] px-3 py-1 text-xs transition ${
                collection?.slug === c.slug ? "bg-ink text-cream" : "bg-cream-dark text-ink-soft hover:text-gold-dark"
              }`}
            >
              {c.label}
            </Link>
          ))}
        </nav>
      )}

      {total > 0 && (
        <Suspense fallback={<ShopFiltersPlaceholder sizes={sizes} />}>
          <ShopFilters sizes={sizes} />
        </Suspense>
      )}

      <div className="mt-6">
        <ShopResults initial={products} total={total} preset={collection?.filter} path={path} />
      </div>

      <PriceList rows={page.priceList} label={collection ? `${collection.label}: price list` : "Price list of all undergarments and nightwear"} />

      {/* Long-form copy + FAQ: the text this landing page ranks on */}
      <section className="mt-12 grid gap-10 md:grid-cols-2">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl">{copy.bodyTitle}</h2>
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink-soft">
            {body.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p>
              Not sure of your size? Use our{" "}
              <Link href="/size-guide" className="text-gold-dark underline">bra size calculator and size charts</Link>.
            </p>
          </div>
          {relatedGuides.length > 0 && (
            <div className="mt-6">
              <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Helpful guides</h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {relatedGuides.map((g) => (
                  <li key={g.slug}>
                    <Link
                      href={`/guides/${g.slug}`}
                      lang={g.lang}
                      className="text-ink underline decoration-parchment underline-offset-4 hover:text-gold-dark"
                    >
                      {g.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        {faqs.length > 0 && (
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl">
              Questions about {/^[A-Z][a-z]/.test(h1) ? h1[0].toLowerCase() + h1.slice(1) : h1}
            </h2>
            <div className="mt-4 divide-y divide-parchment border-y border-parchment">
              {faqs.map((f) => (
                <details key={f.q} className="group py-3" lang={f.roman ? "ur-Latn" : undefined}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium">
                    {f.q} <span className="text-ink-soft transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
