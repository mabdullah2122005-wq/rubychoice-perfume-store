import Link from "next/link";
import { bankEnabled, listWords, prepaidLabels, site } from "@/lib/site";
import { formatPrice } from "@/lib/format";

export const metadata = {
  title: "FAQ — Sizing, Delivery, Cash on Delivery & Exchanges",
  description:
    "Ordering lingerie online in Pakistan from Ruby Choice: bra sizing, Cash on Delivery, delivery times, size exchanges and care.",
  alternates: { canonical: "/faq" },
};

// Payment answers follow what checkout really offers (see prepaidLabels()).
const prepaid = prepaidLabels();
const online = prepaid.filter((m) => m !== "bank transfer");

const faqs = [
  {
    q: "Do you offer Cash on Delivery?",
    a: `Yes — COD is available across all of Pakistan and it's our most popular way to pay. Place your order online, and pay the rider in cash when your parcel arrives. Our courier calls your mobile number before delivery, so please double-check it at checkout.`,
  },
  {
    q: "How long does delivery take, and what does it cost?",
    a: `${site.deliveryNote}. Delivery is a flat ${formatPrice(site.shippingFlatCents)} anywhere in Pakistan, and free on orders over ${formatPrice(site.freeShippingThresholdCents)}.${prepaid.length ? ` It is also free whenever you pay in advance by ${listWords(prepaid)}.` : ""}`,
  },
  ...(bankEnabled()
    ? [
        {
          q: "How does bank transfer work?",
          a: `Choose "Bank transfer" at checkout and we'll show you our account details (${site.bank.bank}) along with your order number. Transfer the total, send us the receipt on WhatsApp (${site.whatsapp.display}), and we ship as soon as the payment is confirmed — usually the same day.`,
        },
      ]
    : []),
  {
    q: "Can I pay online?",
    a: !online.length
      ? "Not yet. Every order is Cash on Delivery for now: you pay the rider in cash when your parcel arrives, so you never pay before you have it."
      : "Yes — choose Card at checkout and enter your Visa/Mastercard details, or choose PayFast to pay with cards, wallets or a bank account on PayFast's secure page (you're redirected there and brought straight back). Either way the payment is processed on a PCI-compliant gateway — we never see or store your card number. Online payments also ship free.",
  },
  {
    q: "How do I use a discount code?",
    a: `Enter your code in the "Discount code" box on the checkout page and press Apply — the discount is deducted from your total before you place the order. One code per order.`,
  },
  {
    q: "How do I find my bra size?",
    a: "Measure snugly under your bust and loosely across the fullest part, then use our bra size calculator on the Size guide page. It suggests your size plus sister sizes to try. You can also send us your measurements on WhatsApp and we'll help.",
  },
  {
    q: "Can I exchange if the size doesn't fit?",
    a: `Yes. Bras, nightwear and shapewear can be exchanged for another size within ${site.exchangeDays} days of delivery if unworn, unwashed and with tags attached. For hygiene reasons, panties can only be exchanged if still in their sealed pack.`,
  },
  {
    q: "What is the difference between padded and non-padded bras?",
    a: "Padded bras have a foam layer in the cups for a smooth shape and no show-through under fitted clothes. Non-padded bras have soft fabric cups that follow your natural shape and breathe better in hot weather. Most women keep both.",
  },
  {
    q: "Do you have plus sizes?",
    a: "Yes, in selected styles. Each product page shows exactly which sizes are in stock, and the Plus size collection brings the larger sizes together. If you can't find your size, message us on WhatsApp.",
  },
  {
    q: "How can I track my order?",
    a: `Use the Track order page (in the footer): enter your order number with the email or mobile you used at checkout — no account needed. If you ordered while signed in, your history also lives under My account → Orders, and you can always message us on WhatsApp (${site.whatsapp.display}) with your order number.`,
  },
  {
    q: "How should I wash my bras?",
    a: "Hand wash in cool water with mild detergent, don't twist, and dry flat in the shade. If you use a machine, put bras in a mesh lingerie bag on a cold, delicate cycle. Never tumble dry.",
  },
];

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <p className="text-xs uppercase tracking-[0.3em] text-gold">Help</p>
      <h1 className="mt-1 font-serif text-4xl sm:text-5xl">Frequently asked questions</h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft">
        Sizing, delivery, payments and exchanges — answered. Can’t find
        what you need?{" "}
        <Link href="/contact" className="text-gold-dark underline hover:no-underline">
          Write to us
        </Link>{" "}
        or message us on{" "}
        <a
          href={`https://wa.me/${site.whatsapp.number}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-gold-dark underline hover:no-underline"
        >
          WhatsApp
        </a>
        .
      </p>

      <div className="mt-10 divide-y divide-parchment border-y border-parchment">
        {faqs.map((f) => (
          <details key={f.q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-xl">
              {f.q}
              <span
                aria-hidden
                className="shrink-0 text-ink-soft transition group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">{f.a}</p>
          </details>
        ))}
      </div>

      <div className="card-panel mt-10 flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="font-serif text-2xl">Still unsure?</h2>
          <p className="mt-1 text-sm text-ink-soft">
            We answer on WhatsApp every day, 10am–10pm.
          </p>
        </div>
        <a
          href={`https://wa.me/${site.whatsapp.number}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary"
        >
          Chat with us
        </a>
      </div>
    </div>
  );
}
