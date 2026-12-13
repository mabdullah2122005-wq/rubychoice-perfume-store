import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { site } from "@/lib/site";
import { collections, type Collection } from "@/lib/collections";
import { buildOrderBy, buildWhere, cardSelect, parseShopQuery, toApiParams } from "@/lib/product-query";
import { parseStringList } from "@/lib/catalog";
import ShopFilters from "./ShopFilters";
import InfiniteProductGrid from "./InfiniteProductGrid";

const PAGE_SIZE = 12;
type SearchParams = Record<string, string | string[] | undefined>;

const LETTER_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "One Size"];
function sizeSortKey(s: string): [number, number, string] {
  const bra = s.match(/^(\d{2})([A-Z]+)$/);
  if (bra) return [0, Number(bra[1]), bra[2]];
  const i = LETTER_ORDER.indexOf(s);
  return [1, i === -1 ? 99 : i, s];
}
function sortSizes(sizes: Iterable<string>): string[] {
  return [...new Set(sizes)].sort((a, b) => {
    const [ga, na, ca] = sizeSortKey(a);
    const [gb, nb, cb] = sizeSortKey(b);
    return ga - gb || na - nb || ca.localeCompare(cb);
  });
}

/** True when the URL narrows the page beyond its canonical content. */
function isFiltered(sp: SearchParams): boolean {
  return ["q", "size", "color", "sale", "price", "stock", "sort", "category", "tag", "style"].some(
    (k) => typeof sp[k] === "string" && sp[k] !== ""
  );
}

const allTitle = "Shop Lingerie Online in Pakistan — Bras, Panties & Nightwear";
const allDescription =
  "Shop all Ruby Choice lingerie: bras, panties, bra & panty sets, nightwear, shapewear and camisoles. Sizes 30A–44DD, discreet packaging and Cash on Delivery.";

export function shopMetadata(collection: Collection | undefined, sp: SearchParams): Metadata {
  const path = collection ? `/shop/${collection.slug}` : "/shop";
  const title = collection?.title ?? allTitle;
  const description = collection?.description ?? allDescription;
  return {
    title,
    description,
    alternates: { canonical: path },
    // Search results / filtered / sorted views: followable but not indexed.
    ...(isFiltered(sp) ? { robots: { index: false, follow: true } } : {}),
    openGraph: { siteName: site.name, type: "website", locale: "en_PK", url: path, title, description },
  };
}

export default async function ShopView({
  collection,
  searchParams,
}: {
  collection?: Collection;
  searchParams: SearchParams;
}) {
  const query = parseShopQuery(searchParams, collection?.filter);
  const where = buildWhere(query);
  const baseWhere = buildWhere(parseShopQuery({}, collection?.filter));

  const [products, total, sizeRows] = await Promise.all([
    db.product.findMany({ where, orderBy: buildOrderBy(query.sort), take: PAGE_SIZE, select: cardSelect }),
    db.product.count({ where }),
    db.product.findMany({ where: baseWhere, select: { sizeOptions: true } }),
  ]);
  const sizes = sortSizes(sizeRows.flatMap((r) => parseStringList(r.sizeOptions)));
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = isFiltered(searchParams);
  const path = collection ? `/shop/${collection.slug}` : "/shop";
  const h1 = query.q && !collection ? `Results for “${query.q}”` : (collection?.h1 ?? "Shop all lingerie");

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
        {collection && !filtered && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">{collection.intro}</p>}
        <p className="mt-1.5 text-sm text-ink-soft">
          {total} product{total === 1 ? "" : "s"}
        </p>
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

      <Suspense>
        <ShopFilters sizes={sizes} />
      </Suspense>

      <div className="mt-6">
        {products.length === 0 ? (
          <div className="py-20 text-center">
            {filtered ? (
              <>
                <p className="font-serif text-2xl">Nothing matches those filters.</p>
                <p className="mt-2 text-sm text-ink-soft">
                  Try another size or colour, or{" "}
                  <Link href={path} className="text-gold-dark underline">clear the filters</Link>.
                </p>
              </>
            ) : (
              <>
                <p className="font-serif text-2xl">New pieces are on the way.</p>
                <p className="mt-2 text-sm text-ink-soft">Tell us what you&rsquo;re looking for and we&rsquo;ll help you find it.</p>
              </>
            )}
            <a
              href={`https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent("Assalam o Alaikum! I'm looking for something specific. Can you help?")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline mt-6"
            >
              Ask us on WhatsApp
            </a>
          </div>
        ) : (
          <InfiniteProductGrid
            // Remount (and reset paging) whenever the filters change.
            key={toApiParams(query).toString()}
            initial={products}
            total={total}
            totalPages={totalPages}
            apiQuery={toApiParams(query).toString()}
          />
        )}
      </div>

      {/* Long-form copy + FAQ: the text this landing page ranks on */}
      {collection && !filtered && (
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
