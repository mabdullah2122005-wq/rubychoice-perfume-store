import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { collections, type Collection } from "@/lib/collections";
import { getShopPage } from "@/lib/catalog-cache";
import ShopFilters, { ShopFiltersPlaceholder } from "./ShopFilters";
import ShopResults from "./ShopResults";

const allTitle = "Shop Lingerie Online in Pakistan — Bras, Nightwear & Shapewear";
const allDescription =
  "Shop all Ruby Choice lingerie: bras, nightwear, bridal sets, shapewear and camisoles. Sizes 28A–44DD, discreet packaging and Cash on Delivery across Pakistan.";

/**
 * Filtered / sorted / searched views share the page's URL plus a query
 * string, and the canonical tag always points at the plain page, so search
 * engines index one copy. A collection with nothing in it yet is kept out of
 * the index (an empty page would count as thin content).
 */
export async function shopMetadata(collection: Collection | undefined): Promise<Metadata> {
  const path = collection ? `/shop/${collection.slug}` : "/shop";
  const title = collection?.title ?? allTitle;
  const description = collection?.description ?? allDescription;
  const { total } = await getShopPage(collection?.slug ?? null);
  return {
    title,
    description,
    alternates: { canonical: path },
    ...(total === 0 ? { robots: { index: false, follow: true } } : {}),
    openGraph: { siteName: site.name, type: "website", locale: "en_PK", url: path, title, description },
  };
}

export default async function ShopView({ collection }: { collection?: Collection }) {
  const { products, total, sizes } = await getShopPage(collection?.slug ?? null);
  const path = collection ? `/shop/${collection.slug}` : "/shop";
  const h1 = collection?.h1 ?? "Shop all lingerie";

  const categoryLinks = collections.filter((c) => c.filter.category && !c.filter.tag && !c.filter.style);
  const moreLinks = collections.filter((c) => c.filter.tag || c.filter.style || c.filter.sale);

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
        name: collection?.h1 ?? "Shop all lingerie",
        url: `${site.url}${path}`,
        description: collection?.description ?? allDescription,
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
      ...(collection && collection.faqs.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: collection.faqs.map((f) => ({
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
        {collection && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">{collection.intro}</p>}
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
      {(collection?.filter.category === "Bras" || !collection || moreLinks.some((m) => m.slug === collection.slug)) && (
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

      {/* Long-form copy + FAQ: the text this landing page ranks on */}
      {collection && (
        <section className="mt-16 grid gap-10 border-t border-parchment pt-10 md:grid-cols-2">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl">About our {collection.label.toLowerCase()}</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink-soft">
              {collection.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
              <p>
                Not sure of your size? Use our{" "}
                <Link href="/size-guide" className="text-gold-dark underline">bra size calculator and size charts</Link>.
              </p>
            </div>
          </div>
          {collection.faqs.length > 0 && (
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl">Questions</h2>
              <div className="mt-4 divide-y divide-parchment border-y border-parchment">
                {collection.faqs.map((f) => (
                  <details key={f.q} className="group py-3">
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
      )}
    </div>
  );
}
