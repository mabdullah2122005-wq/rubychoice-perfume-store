import Link from "next/link";
import { bankEnabled, listWords, prepaidLabels, site } from "@/lib/site";
import PolicyLayout from "@/components/PolicyLayout";

export const metadata = {
  title: "Terms of Service",
  description: `The terms that govern your use of ${site.name} and purchases from our store.`,
  alternates: { canonical: "/terms" },
};

const H = ({ children }: { children: React.ReactNode }) => (
  <h2 className="pt-2 font-serif text-xl text-ink">{children}</h2>
);

export default function TermsPage() {
  const prepaid = prepaidLabels();
  const online = prepaid.filter((m) => m !== "bank transfer");
  return (
    <PolicyLayout title="Terms of Service" updated="19 December 2026">
      <p>
        These terms govern your use of {site.url.replace(/^https?:\/\//, "")} and any
        purchase you make from {site.legalName}. By using the site or placing an
        order, you agree to them.
      </p>

      <H>Products &amp; pricing</H>
      <p>
        We are an online store in Pakistan selling women&apos;s lingerie, nightwear and
        shapewear. We try to describe and picture every product accurately, but colours
        may look slightly different on different screens, and sizing can vary a little
        between styles. Please check the size guide on each product.
        All prices are in Pakistani Rupees (PKR) and include applicable taxes.
        Prices and availability can change without notice; the price charged is the
        one shown at checkout.
      </p>

      <H>Orders</H>
      <p>
        Your order is an offer to buy. We confirm it by email and, for Cash on
        Delivery, by a courier call before delivery. We may cancel or decline an
        order — for example if an item is out of stock, a price was clearly wrong,
        or we suspect fraud or repeated failed deliveries — and will refund any
        amount already paid.
      </p>

      <H>Payment</H>
      <p>
        We accept {listWords(["Cash on Delivery", ...prepaid], "and")}.
        {online.length > 0 &&
          " Online payments are processed by our payment provider on secure, PCI-compliant systems; we never see or store your card number."}
        {bankEnabled() && " Bank-transfer orders are dispatched once payment is confirmed."}
      </p>

      <H>Shipping &amp; returns</H>
      <p>
        Delivery timeframes and charges are set out in our{" "}
        <Link href="/shipping" className="text-gold-dark underline hover:no-underline">
          Shipping &amp; Delivery policy
        </Link>
        , and exchanges, returns and refunds in our{" "}
        <Link href="/returns" className="text-gold-dark underline hover:no-underline">
          Exchange &amp; Return Policy
        </Link>
        . Both form part of these terms.
      </p>

      <H>Accounts</H>
      <p>
        If you create an account, you&apos;re responsible for keeping your password
        confidential and for activity under your account. Let us know immediately if
        you suspect unauthorised use.
      </p>

      <H>Acceptable use &amp; intellectual property</H>
      <p>
        All content on this site — text, photography, logos and the {site.name} name
        — belongs to us and may not be copied or used without permission. You agree
        not to misuse the site, attempt to disrupt it, or use it for anything
        unlawful.
      </p>

      <H>Liability</H>
      <p>
        Please follow the care instructions on each product and stop wearing an item if
        it causes irritation. To the
        extent permitted by law, our liability for any order is limited to the amount
        you paid for it.
      </p>

      <H>Contact &amp; governing law</H>
      <p>
        These terms are governed by the laws of Pakistan. Questions? Reach us via
        our{" "}
        <Link href="/contact" className="text-gold-dark underline hover:no-underline">
          contact page
        </Link>{" "}
        or WhatsApp at{" "}
        <a
          href={`https://wa.me/${site.whatsapp.number}`}
          className="text-gold-dark underline hover:no-underline"
        >
          {site.whatsapp.display}
        </a>
        .
      </p>
    </PolicyLayout>
  );
}
