import Link from "next/link";
import { describeSizes } from "@/lib/collections";
import { formatPrice } from "@/lib/format";
import { site } from "@/lib/site";

export type PriceRow = {
  slug: string;
  name: string;
  category: string;
  sizes: string[];
  priceCents: number;
  soldOut: boolean;
};

const sizeText = (sizes: string[]) => describeSizes(sizes).replace(/^b/, "B");

/**
 * Every piece on a shop page with its sizes and price, cheapest first, folded
 * shut under the grid. For shoppers who search "bra price in Pakistan", and for
 * search engines: the grid loads more products on scroll, which they never do,
 * so these links are how they reach every product. On /shop it is split by
 * category.
 */
export default function PriceList({ rows, label }: { rows: PriceRow[]; label: string }) {
  if (rows.length === 0) return null;
  const groups = site.categories.map((c) => ({ name: c as string, rows: rows.filter((r) => r.category === c) })).filter((g) => g.rows.length > 0);
  return (
    <details className="group mt-12 border-y border-parchment">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-base">
        <h2>{label}</h2>
        <span className="text-xl font-light text-ink-soft transition group-open:rotate-45" aria-hidden="true">+</span>
      </summary>
      <div className={groups.length > 1 ? "gap-x-12 lg:columns-2" : "max-w-3xl"}>
        {groups.map((g) => (
          <table key={g.name} className="mb-6 w-full break-inside-avoid text-left text-sm">
            {groups.length > 1 && <caption className="pb-1 text-left text-[11px] font-medium uppercase tracking-[0.2em]">{g.name}</caption>}
            <thead className="sr-only">
              <tr>
                <th scope="col">Piece</th>
                <th scope="col">Sizes</th>
                <th scope="col">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-parchment">
              {g.rows.map((r) => (
                <tr key={r.slug}>
                  <td className="py-2.5 pr-3">
                    <Link href={`/product/${r.slug}`} prefetch={false} className="transition hover:text-gold">
                      {r.name}
                    </Link>
                    <span className="block text-xs text-ink-soft sm:hidden">{sizeText(r.sizes)}</span>
                  </td>
                  <td className="hidden py-2.5 pr-3 text-ink-soft sm:table-cell">{sizeText(r.sizes)}</td>
                  <td className="whitespace-nowrap py-2.5 text-right">
                    {formatPrice(r.priceCents)}
                    {r.soldOut && <span className="block text-xs text-ink-soft">Sold out</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
    </details>
  );
}
