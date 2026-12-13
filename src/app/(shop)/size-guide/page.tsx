import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import BraSizeCalculator from "@/components/BraSizeCalculator";
import { BraChart, LetterChart } from "@/components/SizeCharts";

const title = "Bra Size Calculator & Size Chart (Pakistan) — Find Your Size";
const description =
  "Find your bra size in a minute: free bra size calculator, how to measure at home, an easy bra size chart (30A–44DD), sister sizes, and the S–4XL panty & nightwear chart.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/size-guide" },
  openGraph: { siteName: site.name, type: "website", locale: "en_PK", url: "/size-guide", title, description },
};

const measureSteps = [
  {
    t: "Underbust",
    d: "Wrap the tape snugly around your ribcage, right under your bust where a bra band sits. Keep it level and breathe out normally.",
  },
  {
    t: "Bust",
    d: "Wrap the tape loosely around the fullest part of your bust, straight across your back. Don't pull it tight.",
  },
];

const tips = [
  "Wear a non-padded bra, or no bra.",
  "Stand straight and keep the tape level all the way round.",
  "Use a soft sewing tape, in inches or cm.",
];

const fitChecks = [
  { problem: "Band rides up at the back", fix: "Band too loose. Go one band smaller and one cup bigger (36B → 34C)." },
  { problem: "Band digs in or leaves marks", fix: "Band too tight. Go one band bigger and one cup smaller (34C → 36B)." },
  { problem: "Spilling over the top or sides", fix: "Cup too small. Go one cup bigger (34B → 34C)." },
  { problem: "Gaps or wrinkles in the cups", fix: "Cup too big. Go one cup smaller (34C → 34B)." },
  { problem: "Straps keep slipping", fix: "Shorten the straps. If they still slip, the band is too loose: one band smaller, one cup bigger." },
  { problem: "Middle part lifts off your chest", fix: "The cups are usually too small. Go one cup bigger." },
];

const faqs = [
  {
    q: "What is my bra size if my underbust is 32 and bust is 36 inches?",
    a: "Your band is 32. Your bust is 4 inches more than the band, which is a D cup, so start with 32D. If the band feels tight, try 34C; if it feels loose, try 30DD.",
  },
  {
    q: "My underbust is an odd number, like 33. Which band do I choose?",
    a: "Round up to the next even number: 33 inches is a 34 band. Round half inches to the nearest whole inch first (32½ → 33 → 34).",
  },
  {
    q: "What are sister sizes?",
    a: "Sizes with the same cup size on a different band, like 32D, 34C and 36B. If the band is loose, go one band smaller and one cup bigger. If it's tight, go one band bigger and one cup smaller.",
  },
  {
    q: "Which hook should a new bra fit on?",
    a: "The loosest hook. Bands stretch as you wear them, so you move to the tighter hooks over time.",
  },
  {
    q: "What size panty goes with my bra?",
    a: "By bra band: 30–32 → S, 34 → M, 36 → L, 38 → XL, 40 → XXL, 42 → 3XL, 44 → 4XL. Our bra & panty sets use this. For panties bought on their own, choose by your hip measurement in the S–4XL chart.",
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

const sectionTitle = "mt-3 font-serif text-[1.75rem] leading-[1.1] tracking-[-0.01em] sm:text-[2.3rem]";

export default function SizeGuidePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <nav aria-label="Breadcrumb" className="text-xs text-ink-soft">
        <Link href="/" className="hover:text-ink">Home</Link> <span aria-hidden="true">/</span>{" "}
        <span className="text-ink">Size guide</span>
      </nav>

      {/* ————— Measure + calculator ————— */}
      <div className="mt-6 grid items-start gap-10 md:grid-cols-2 md:gap-14">
        <div>
          <p className="eyebrow">Size guide</p>
          <h1 className="mt-3 font-serif text-[2.2rem] leading-[1.08] tracking-[-0.01em] sm:text-5xl">
            Find your <em className="font-normal text-gold">size</em>
          </h1>
          <p className="mt-4 max-w-md leading-relaxed text-ink-soft">
            Take two measurements with a soft tape and type them into the calculator. It does the
            maths for you.
          </p>

          <ol className="mt-7 space-y-5">
            {measureSteps.map((s, i) => (
              <li key={s.t} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-medium text-white">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-medium">Measure your {s.t.toLowerCase()}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-ink-soft">{s.d}</span>
                </span>
              </li>
            ))}
          </ol>

          <ul className="mt-6 space-y-1.5 border-l-2 border-champagne pl-4 text-sm text-ink-soft">
            {tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>

          <p className="mt-6 text-xs text-ink-soft">
            Jump to:{" "}
            <a href="#bra-chart" className="text-gold underline underline-offset-2">bra size chart</a>
            {" · "}
            <a href="#letter-chart" className="text-gold underline underline-offset-2">S–4XL chart</a>
            {" · "}
            <a href="#fit-check" className="text-gold underline underline-offset-2">fit check</a>
          </p>
        </div>
        <div className="md:sticky md:top-40">
          <BraSizeCalculator />
        </div>
      </div>

      {/* ————— Bra chart ————— */}
      <section className="mt-16 scroll-mt-40 border-t border-parchment pt-12" id="bra-chart" aria-labelledby="bra-chart-title">
        <p className="eyebrow">Bras</p>
        <h2 id="bra-chart-title" className={sectionTitle}>
          Bra size <em className="font-normal text-gold">chart</em>
        </h2>
        <p className="mb-6 mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
          Your band comes from your underbust, and your cup from how much bigger your bust is: every
          inch over the band is one cup (1 = A, 2 = B, 3 = C, 4 = D, 5 = DD).
        </p>
        <BraChart />
      </section>

      {/* ————— S–4XL chart ————— */}
      <section className="mt-16 scroll-mt-40 border-t border-parchment pt-12" id="letter-chart" aria-labelledby="letter-chart-title">
        <p className="eyebrow">Panties, nightwear &amp; shapewear</p>
        <h2 id="letter-chart-title" className={sectionTitle}>
          S–4XL size <em className="font-normal text-gold">chart</em>
        </h2>
        <div className="mt-6">
          <LetterChart />
        </div>
      </section>

      {/* ————— Fit check ————— */}
      <section className="mt-16 scroll-mt-40 border-t border-parchment pt-12" id="fit-check" aria-labelledby="fit-check-title">
        <p className="eyebrow">Already have a bra?</p>
        <h2 id="fit-check-title" className={sectionTitle}>
          Quick fit <em className="font-normal text-gold">check</em>
        </h2>
        <dl className="mt-6 grid gap-x-10 border-t border-parchment sm:grid-cols-2">
          {fitChecks.map((f) => (
            <div key={f.problem} className="border-b border-parchment py-4">
              <dt className="font-medium">{f.problem}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-ink-soft">{f.fix}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ————— Questions + help ————— */}
      <section className="mt-16 grid gap-10 border-t border-parchment pt-12 md:grid-cols-2" aria-labelledby="size-faq">
        <div>
          <p className="eyebrow">Good to know</p>
          <h2 id="size-faq" className={sectionTitle}>
            Size <em className="font-normal text-gold">questions</em>
          </h2>
          <div className="mt-6 divide-y divide-parchment border-y border-parchment">
            {faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px]">
                  {f.q}
                  <span className="text-lg font-light text-ink-soft transition group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
        <div className="self-start border border-parchment bg-surface p-6 sm:p-8">
          <p className="text-xl">Still unsure?</p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Send us your two measurements on WhatsApp and we&apos;ll suggest a size and style. If it
            doesn&apos;t fit, you can exchange it within {site.exchangeDays} days.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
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
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/shop/bras" className="link-caps text-ink">Shop bras</Link>
            <Link href="/shop/panties" className="link-caps text-ink">Panties</Link>
            <Link href="/shop/nightwear" className="link-caps text-ink">Nightwear</Link>
            <Link href="/shop/plus-size-lingerie" className="link-caps text-ink">Plus size</Link>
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
