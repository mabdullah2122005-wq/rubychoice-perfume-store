import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import BraSizeCalculator from "@/components/BraSizeCalculator";
import { BraChart, LetterChart } from "@/components/SizeCharts";

const title = "Bra Size Calculator & Size Chart (Pakistan) — Find Your Size";
const description =
  "Find your bra size in a minute: free bra size calculator, how to measure at home, band and cup chart, sister sizes, and S–4XL panty & nightwear chart.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/size-guide" },
  openGraph: { siteName: site.name, type: "website", locale: "en_PK", url: "/size-guide", title, description },
};

const steps = [
  {
    n: "1",
    t: "Measure under your bust",
    d: "Wrap the tape snugly around your ribcage, right under the bust, keeping it level. Round to the nearest even inch: this is your band (e.g. 33 in → 34).",
  },
  {
    n: "2",
    t: "Measure across the fullest part",
    d: "Wrap the tape loosely around the fullest part of your bust, straight across your back. Don't pull tight.",
  },
  {
    n: "3",
    t: "Subtract to find your cup",
    d: "Bust minus band: 1 in = A, 2 in = B, 3 in = C, 4 in = D, 5 in = DD. Example: 37 − 34 = 3 → 34C.",
  },
];

const fitChecks = [
  { problem: "Band rides up at the back", fix: "Band too big. Go down a band, up a cup (36B → 34C)." },
  { problem: "Band digs in or leaves marks", fix: "Band too small. Go up a band, down a cup (34C → 36B)." },
  { problem: "Spilling over the top or sides", fix: "Cup too small. Go up a cup (34B → 34C)." },
  { problem: "Gaps or wrinkles in the cup", fix: "Cup too big. Go down a cup (34C → 34B)." },
  { problem: "Straps slip or dig in", fix: "Adjust straps; if the band is loose, it isn't supporting you — size down the band." },
  { problem: "Centre gore lifts off your chest", fix: "Cups too small, or band too loose. Try a cup up first." },
];

const faqs = [
  {
    q: "What is my bra size if my underbust is 32 and bust is 36 inches?",
    a: "Your band is 32 and the difference is 4 inches, which is a D cup, so start with 32D. Sister sizes to try are 34C and 30DD.",
  },
  {
    q: "What are sister sizes?",
    a: "Bras that hold the same cup volume on a different band. 34C, 32D and 36B are sister sizes. Go down a band and up a cup if the band is loose; up a band and down a cup if it's tight.",
  },
  {
    q: "Which hook should a new bra fit on?",
    a: "The loosest hook. Bands stretch as you wear them, so you move to the tighter hooks over time.",
  },
  {
    q: "What size panty goes with my bra?",
    a: "As a rough guide: 30–32 band → S, 34 → M, 36 → L, 38 → XL, 40–42 → XXL, 44 → 3XL. Check the hip measurement in the chart below for the best fit.",
  },
  {
    q: "What if the size I ordered doesn't fit?",
    a: `Exchange it within ${site.exchangeDays} days of delivery for another size, as long as it's unworn with tags attached. Message us on WhatsApp and we'll arrange it.`,
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: site.url },
        { "@type": "ListItem", position: 2, name: "Size guide", item: `${site.url}/size-guide` },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function SizeGuidePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <nav aria-label="Breadcrumb" className="text-xs text-ink-soft">
        <Link href="/" className="hover:text-ink">Home</Link> <span aria-hidden="true">/</span>{" "}
        <span className="text-ink">Size guide</span>
      </nav>

      <div className="mt-6 grid items-start gap-8 md:grid-cols-2 md:gap-12">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">Size guide</p>
          <h1 className="mt-2 font-serif text-3xl leading-tight sm:text-5xl">
            Bra size calculator &amp; size chart
          </h1>
          <p className="mt-4 max-w-md leading-relaxed text-ink-soft">
            Most women are wearing the wrong bra size, usually a band that&apos;s too big and cups
            that are too small. Take two measurements with a soft tape and find the size that
            actually fits.
          </p>
          <ol className="mt-6 space-y-4">
            {steps.map((s) => (
              <li key={s.n} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold font-semibold text-white">
                  {s.n}
                </span>
                <span>
                  <span className="block font-semibold">{s.t}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-ink-soft">{s.d}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="md:sticky md:top-40">
          <BraSizeCalculator />
        </div>
      </div>

      <section className="mt-14" aria-labelledby="bra-chart">
        <h2 id="bra-chart" className="font-serif text-2xl sm:text-3xl">Bra size chart</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">
          Find your band from your underbust, then your cup from the difference between your bust and band.
        </p>
        <div className="mt-5">
          <BraChart />
        </div>
      </section>

      <section className="mt-14" aria-labelledby="letter-chart">
        <h2 id="letter-chart" className="font-serif text-2xl sm:text-3xl">Panty, nightwear &amp; shapewear size chart</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">
          For S–4XL items. If you&apos;re between sizes, choose the larger size for nightwear and
          the size that matches your hips for panties and shapewear.
        </p>
        <div className="mt-5">
          <LetterChart />
        </div>
      </section>

      <section className="mt-14" aria-labelledby="fit-check">
        <h2 id="fit-check" className="font-serif text-2xl sm:text-3xl">Is your bra the right size? Quick fit check</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {fitChecks.map((f) => (
            <div key={f.problem} className="card-panel p-4">
              <p className="font-semibold">{f.problem}</p>
              <p className="mt-1 text-sm text-ink-soft">{f.fix}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14 grid gap-10 md:grid-cols-2" aria-labelledby="size-faq">
        <div>
          <h2 id="size-faq" className="font-serif text-2xl sm:text-3xl">Size questions</h2>
          <div className="mt-4 divide-y divide-parchment border-y border-parchment">
            {faqs.map((f) => (
              <details key={f.q} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium">
                  {f.q} <span className="text-ink-soft transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
        <div className="card-panel self-start p-6">
          <p className="font-serif text-xl">Still unsure?</p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Send us your two measurements on WhatsApp and we&apos;ll suggest a size and style. And
            if it doesn&apos;t fit, you can exchange it within {site.exchangeDays} days.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href={`https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent("Hi! Can you help me find my bra size? My measurements are: underbust ___ in, bust ___ in.")}`}
              className="btn-primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              Ask on WhatsApp
            </a>
            <Link href="/guides/how-to-measure-bra-size" className="btn-outline">
              Full measuring guide
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            <Link href="/shop/bras" className="chip hover:border-gold">Shop bras</Link>
            <Link href="/shop/plus-size-lingerie" className="chip hover:border-gold">Plus size</Link>
            <Link href="/shop/panties" className="chip hover:border-gold">Panties</Link>
            <Link href="/shop/nightwear" className="chip hover:border-gold">Nightwear</Link>
          </div>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </div>
  );
}
