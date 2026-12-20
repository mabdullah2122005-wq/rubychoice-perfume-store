import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { seoTitle, site } from "@/lib/site";
import { guides } from "@/lib/guides";

const title = "Bra Size, Inner Wear & Nightwear Guides";
const description =
  "Simple guides for women in Pakistan: bra sizes and types with pictures, inner wear names in Urdu, what to wear under white, nightwear fabrics and care.";

export const metadata: Metadata = {
  title: seoTitle(title),
  description,
  alternates: { canonical: "/guides" },
  openGraph: { siteName: site.name, type: "website", locale: "en_PK", url: "/guides", title, description },
};

export default function GuidesPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${site.url}/guides` },
        ],
      },
      {
        "@type": "ItemList",
        itemListElement: guides.map((g, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: `${site.url}/guides/${g.slug}`,
          name: g.title,
        })),
      },
    ],
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <nav aria-label="Breadcrumb" className="text-xs text-ink-soft">
        <Link href="/" className="hover:text-ink">Home</Link> <span aria-hidden="true">/</span>{" "}
        <span className="text-ink">Guides</span>
      </nav>
      <p className="mt-6 text-xs font-semibold uppercase tracking-[0.22em] text-gold">Fit &amp; style</p>
      <h1 className="mt-2 font-serif text-3xl sm:text-5xl">Lingerie guides</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">
        Plain-language answers to the questions women ask us most: how to find your size, which
        style to choose, and how to make it last.
      </p>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map((g) => (
          <Link
            key={g.slug}
            lang={g.lang}
            href={`/guides/${g.slug}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-parchment bg-surface transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/10"
          >
            <span className="relative block aspect-[16/10] overflow-hidden bg-cream-dark">
              <Image src={g.image} alt="" fill sizes="(max-width: 640px) 92vw, 360px" className="object-cover transition duration-700 group-hover:scale-[1.04]" />
            </span>
            <span className="flex flex-1 flex-col p-5">
              <span className="text-xs text-ink-soft">{g.readMins} min read</span>
              <span className="mt-1 font-serif text-xl leading-snug group-hover:text-gold-dark">{g.title}</span>
              <span className="mt-2 text-sm leading-relaxed text-ink-soft">{g.excerpt}</span>
              <span className="mt-auto pt-4 text-sm font-medium text-gold">Read guide →</span>
            </span>
          </Link>
        ))}
        <Link
          href="/size-guide"
          className="flex flex-col justify-center rounded-2xl bg-gold p-6 text-white transition hover:bg-gold-dark"
        >
          <span className="text-xs uppercase tracking-[0.2em] text-white/80">Tool</span>
          <span className="mt-2 font-serif text-2xl">Bra size calculator</span>
          <span className="mt-2 text-sm text-white/85">Two measurements, one minute. Get your size and sister sizes.</span>
          <span className="mt-4 text-sm font-semibold">Find my size →</span>
        </Link>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </div>
  );
}
