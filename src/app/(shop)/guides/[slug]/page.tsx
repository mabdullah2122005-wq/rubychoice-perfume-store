import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { site } from "@/lib/site";
import { guides, getGuide } from "@/lib/guides";
import { getCollection } from "@/lib/collections";
import { emptyCollectionSlugs } from "@/lib/catalog-cache";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuide(slug);
  // The root loading.tsx streams the response, so a missing guide can't send
  // a 404 status — mark it noindex instead (same as /shop/[collection]).
  if (!g) return { title: "Not found", robots: { index: false } };
  const path = `/guides/${g.slug}`;
  return {
    title: g.metaTitle,
    description: g.description,
    alternates: { canonical: path },
    openGraph: {
      siteName: site.name,
      type: "article",
      locale: "en_PK",
      url: path,
      title: g.metaTitle,
      description: g.description,
      publishedTime: g.published,
      modifiedTime: g.updated,
      images: [g.image],
    },
  };
}

// Every guide is pre-built. No dynamicParams = false (see shop/[collection]);
// unknown slugs go through notFound().
export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();

  // Empty collection pages are noindex, so don't send readers (or Google) there.
  const empty = new Set(await emptyCollectionSlugs());
  const related = g.related
    .filter((s) => !empty.has(s))
    .map((s) => getCollection(s))
    .filter((c) => c !== undefined);
  // Guides about the same collections first.
  const overlap = (x: (typeof guides)[number]) => x.related.filter((s) => g.related.includes(s)).length;
  const others = guides
    .filter((x) => x.slug !== g.slug)
    .map((x, i) => ({ x, i, n: overlap(x) }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .slice(0, 3)
    .map(({ x }) => x);
  const url = `${site.url}/guides/${g.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: g.title,
        description: g.description,
        image: `${site.url}${g.image}`,
        datePublished: g.published,
        dateModified: g.updated,
        mainEntityOfPage: url,
        author: { "@type": "Organization", name: site.name, url: site.url },
        publisher: { "@type": "Organization", name: site.name, url: site.url },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${site.url}/guides` },
          { "@type": "ListItem", position: 3, name: g.title, item: url },
        ],
      },
    ],
  };

  return (
    <article className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <nav aria-label="Breadcrumb" className="text-xs text-ink-soft">
        <Link href="/" className="hover:text-ink">Home</Link> <span aria-hidden="true">/</span>{" "}
        <Link href="/guides" className="hover:text-ink">Guides</Link> <span aria-hidden="true">/</span>{" "}
        <span className="text-ink">{g.title}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="max-w-2xl">
          <h1 className="font-serif text-3xl leading-tight sm:text-5xl">{g.title}</h1>
          <p className="mt-3 text-xs text-ink-soft">
            Updated {formatDate(g.updated)} · {g.readMins} min read · by the {site.name} fit team
          </p>
          <p className="mt-5 text-lg leading-relaxed text-ink-soft">{g.excerpt}</p>

          <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl border border-parchment bg-cream-dark">
            <Image src={g.image} alt="" fill preload sizes="(max-width: 1024px) 92vw, 672px" className="object-cover" />
          </div>

          <div className="mt-8 space-y-8">
            {g.sections.map((s) => (
              <section key={s.h}>
                <h2 className="font-serif text-2xl">{s.h}</h2>
                {s.p?.map((para) => (
                  <p key={para.slice(0, 40)} className="mt-3 leading-relaxed text-ink-soft">{para}</p>
                ))}
                {s.list && (
                  <ul className="mt-3 space-y-2">
                    {s.list.map((li) => (
                      <li key={li} className="flex gap-3 leading-relaxed text-ink-soft">
                        <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                        {li}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="mt-10 rounded-2xl bg-cream-dark p-6">
            <p className="font-serif text-xl">Find your size in a minute</p>
            <p className="mt-1 text-sm text-ink-soft">
              Use our free bra size calculator, then shop knowing you can exchange the size within {site.exchangeDays} days.
            </p>
            <Link href="/size-guide" className="btn-primary mt-4">Bra size calculator</Link>
          </div>
        </div>

        <aside className="below-nav space-y-6 lg:sticky lg:self-start">
          {related.length > 0 && (
            <div className="card-panel p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Shop the guide</p>
              <ul className="mt-3 space-y-2">
                {related.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/shop/${c.slug}`} className="flex items-center justify-between rounded-xl bg-cream-dark px-3 py-2.5 text-sm transition hover:bg-gold hover:text-white">
                      {c.label} <span aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="card-panel p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">More guides</p>
            <ul className="mt-3 space-y-3">
              {others.map((o) => (
                <li key={o.slug}>
                  <Link href={`/guides/${o.slug}`} className="text-sm leading-snug hover:text-gold-dark">
                    {o.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </article>
  );
}
