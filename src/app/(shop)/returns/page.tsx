import Link from "next/link";
import { prepaidLabels, site } from "@/lib/site";
import PolicyLayout from "@/components/PolicyLayout";

export const metadata = {
  title: "Exchange & Return Policy",
  description: `${site.name}'s size exchange, return and refund policy for bras, panties, nightwear and shapewear. ${site.exchangeDays}-day size exchanges.`,
  alternates: { canonical: "/returns" },
};

const H = ({ children }: { children: React.ReactNode }) => (
  <h2 className="pt-2 font-serif text-xl text-ink">{children}</h2>
);

export default function ReturnsPolicyPage() {
  return (
    <PolicyLayout title="Exchange & Return Policy" updated="19 December 2026">
      <p>
        Getting the right fit matters. If something isn&apos;t right, here&apos;s how
        exchanges, returns and refunds work.
      </p>

      <H>{site.exchangeDays}-day size exchanges</H>
      <p>
        Bras, nightwear, shapewear, camisoles and slips can be exchanged for a different size
        or colour within {site.exchangeDays} days of delivery, as long as they are unworn,
        unwashed, and have all tags and original packaging attached. Exchanges are subject
        to stock availability.
      </p>

      <H>Hygiene rules</H>
      <p>
        For your health and the health of every customer, panties, briefs and any item
        worn next to intimate areas can only be exchanged or returned if they are still in
        their <strong className="text-ink">original sealed pack</strong>. Items that have
        been worn, washed, or had their hygiene liner removed cannot be accepted, unless
        they are faulty.
      </p>

      <H>Damaged, faulty or wrong items</H>
      <p>
        If your order arrives damaged, faulty, or is not what you ordered, please contact us
        within 48 hours of delivery with a photo. We&apos;ll send a free replacement or give a
        full refund, including any delivery charge.
      </p>

      <H>How to start an exchange or return</H>
      <p>
        Message us on WhatsApp at{" "}
        <a
          href={`https://wa.me/${site.whatsapp.number}`}
          className="text-gold-dark underline hover:no-underline"
        >
          {site.whatsapp.display}
        </a>{" "}
        or via our{" "}
        <Link href="/contact" className="text-gold-dark underline hover:no-underline">
          contact page
        </Link>{" "}
        with your order number, the item, and the size you&apos;d like instead. We&apos;ll confirm
        the return address and next steps. Please don&apos;t send items back without
        contacting us first. Not sure which size to swap to? See our{" "}
        <Link href="/size-guide" className="text-gold-dark underline hover:no-underline">
          size guide
        </Link>
        .
      </p>

      <H>Delivery costs for exchanges</H>
      <p>
        Return shipping for a size exchange is the customer&apos;s responsibility. If the item
        was faulty or we sent the wrong item, we cover all delivery costs.
      </p>

      <H>Refunds</H>
      <p>
        Where an exchange isn&apos;t possible (for example, the size is out of stock), we issue a
        refund of the product price within 3–5 working days of receiving and inspecting the
        item. {prepaidLabels().length > 0 && "Online payments are refunded to the original payment method. "}
        Cash-on-Delivery orders are refunded by bank transfer to an account you provide.
        Original delivery charges are non-refundable unless the item was faulty or sent in
        error.
      </p>

      <H>Non-returnable items</H>
      <p>
        Worn or washed items, panties and briefs that are no longer sealed, items without
        tags or original packaging, and items marked as final sale cannot be exchanged or
        returned unless faulty.
      </p>
    </PolicyLayout>
  );
}
