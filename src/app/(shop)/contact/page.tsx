import ContactForm from "@/components/ContactForm";
import { site } from "@/lib/site";

export const metadata = {
  title: { absolute: "Contact Ruby Choice — WhatsApp & Email Support" },
  description:
    "Questions about an order, sizing or an exchange? Message Ruby Choice on WhatsApp or send us a note. We reply within one working day.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <p className="text-xs uppercase tracking-[0.3em] text-gold-dark">Contact</p>
      <h1 className="mt-2 font-serif text-4xl">We&apos;re here to help</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        Questions about an order, help finding your size, an exchange, or wholesale. We read
        everything and reply within one working day. For the quickest answer, message us on{" "}
        <a
          href={`https://wa.me/${site.whatsapp.number}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-gold-dark underline hover:no-underline"
        >
          WhatsApp ({site.whatsapp.display})
        </a>
        .
      </p>
      <div className="mt-8">
        <ContactForm />
      </div>
    </div>
  );
}
