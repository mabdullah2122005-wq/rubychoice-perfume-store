import { site } from "@/lib/site";

const promises = [
  { title: "Discreet packaging", text: "Plain, unbranded parcels" },
  { title: "Cash on Delivery", text: "Pay when it arrives" },
  { title: `${site.exchangeDays}-day exchange`, text: "Wrong size? Swap it" },
  { title: "Sizes 30A–44DD", text: "Plus S to 4XL" },
];

/**
 * The four store promises as a light strip (2 × 2 on phones, one row from md).
 * The homepage shows it above "About + FAQ"; every other page shows it at the
 * top of the footer (the footer skips it on the homepage so it never repeats).
 */
export default function PromiseStrip() {
  return (
    <div className="border-t border-parchment bg-surface text-ink">
      <ul className="mx-auto grid max-w-7xl grid-cols-2 px-4 sm:px-6 md:grid-cols-4">
        {promises.map((p, i) => (
          <li
            key={p.title}
            className={`flex flex-col items-center gap-1 px-2 py-5 text-center md:py-6 ${
              i % 2 === 1 ? "border-l border-parchment" : ""
            } ${i === 2 ? "md:border-l" : ""} ${i > 1 ? "border-t border-parchment md:border-t-0" : ""}`}
          >
            <span className="text-[10.5px] font-medium uppercase tracking-[0.22em]">{p.title}</span>
            <span className="text-xs text-ink-soft">{p.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
