import Link from "next/link";
import { site } from "@/lib/site";
import { formatPrice } from "@/lib/format";

export const metadata = {
  title: { absolute: "About Ruby Choice — Online Lingerie Store in Pakistan" },
  description: `Why we started ${site.name}: comfortable, well-fitting bras, panties and nightwear for women in Pakistan, delivered discreetly with Cash on Delivery.`,
  alternates: { canonical: "/about" },
};

const promises = [
  { t: "Fit first", d: "Real band and cup sizes on every bra, a free bra size calculator, and help on WhatsApp if you're unsure." },
  { t: "Complete privacy", d: "Plain, unbranded packaging with no product details on the outside. Your order is nobody's business but yours." },
  { t: "Comfort for our climate", d: "Breathable cotton for long summers, soft linings, and fabrics chosen to be worn all day." },
  { t: "No-risk ordering", d: `Cash on Delivery nationwide and size exchanges within ${site.exchangeDays} days.` },
];

export default function AboutPage() {
  return (
    <div>
      <section className="bg-cream-dark">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-20">
          <p className="text-xs uppercase tracking-[0.3em] text-gold-dark">Our story</p>
          <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">
            Lingerie that fits, <em className="text-gold-dark">without the awkwardness</em>
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-2xl space-y-6 px-4 py-14 leading-relaxed text-ink-soft sm:px-6">
        <p>
          For most women in Pakistan, buying a bra means a crowded bazaar stall, a male
          shopkeeper, no trial room and a guess at the size. So most of us end up wearing the
          wrong size, usually a band that&apos;s too loose and cups that are too small, and
          simply accept that bras are uncomfortable.
        </p>
        <p>
          {site.name} exists to fix that. We stock bras, panties, nightwear and shapewear in a
          proper range of sizes, explain every product clearly (fabric, padding, wire, fit), and
          give you simple tools to find your size at home.
        </p>
        <p>
          Every order ships in plain, unbranded packaging. You can pay with Cash on Delivery
          anywhere in Pakistan, delivery is free over {formatPrice(site.freeShippingThresholdCents)},
          and if the size isn&apos;t right, you can exchange it.
        </p>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {promises.map((p) => (
            <div key={p.t} className="card-panel p-5">
              <p className="font-serif text-xl">{p.t}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{p.d}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/shop" className="btn-primary">
            Shop the collection
          </Link>
          <Link href="/size-guide" className="btn-outline">
            Find my size
          </Link>
        </div>
      </section>
    </div>
  );
}
