import Link from "@/components/admin/AdminLink";
import type { CustomerWishlist, WishlistProduct } from "@/lib/favourites";
import { formatPrice } from "@/lib/format";
import { Empty, Panel, Pill, ProductThumb } from "./ui";

const TOP = 6;
const MAX_NAMES = 3;

/** "Ayesha Khan, Sara Malik +2 more · 3 guests" (names link to the customer). */
function SavedBy({ p, names }: { p: WishlistProduct; names: boolean }) {
  if (p.customers === 0) return <>Only your own team</>;
  if (!names) return null;
  const guests = p.guests > 0 ? `${p.guests} guest${p.guests === 1 ? "" : "s"}` : "";
  const more = p.people.length - MAX_NAMES;
  return (
    <>
      {p.people.slice(0, MAX_NAMES).map((c, i) => (
        <span key={c.email}>
          {i > 0 && ", "}
          <Link href={`/admin/customers/${encodeURIComponent(c.email)}`} className="text-ink hover:underline" title={c.email}>
            {c.name}
          </Link>
        </span>
      ))}
      {more > 0 && ` +${more} more`}
      {p.people.length > 0 && guests && " · "}
      {guests}
    </>
  );
}

/**
 * Admin home: the products customers have hearted, most saved first. `names` =
 * this person may see customers; `editable` = may open products.
 */
export default function WishlistPanel({
  data,
  names,
  editable,
  showAll,
  ago,
}: {
  data: CustomerWishlist;
  names: boolean;
  editable: boolean;
  showAll: boolean;
  ago: (d: Date) => string;
}) {
  const total = data.products.length;
  const shown = showAll ? data.products : data.products.slice(0, TOP);

  return (
    <div id="wishlist" className="scroll-mt-24">
      <Panel
        title={
          <>
            Customer wishlist
            {data.saves > 0 && (
              <span className="ml-2 font-normal text-ink-soft">
                {data.saves} save{data.saves === 1 ? "" : "s"} · {total} product{total === 1 ? "" : "s"}
              </span>
            )}
          </>
        }
        action={
          total > TOP && (
            <Link href={showAll ? "/admin#wishlist" : "/admin?wishlist=all#wishlist"} className="whitespace-nowrap text-xs text-gold-dark hover:underline">
              {showAll ? "Show top 6" : `Show all ${total} →`}
            </Link>
          )
        }
        bodyClassName=""
      >
        {total === 0 ? (
          <Empty>Nothing saved yet. When a customer taps the heart on a product, it shows here.</Empty>
        ) : (
          <ul className="divide-y divide-parchment/70">
            {shown.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-5 py-2.5 text-sm sm:gap-4">
                <ProductThumb src={p.image} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {editable ? (
                      <Link href={`/admin/products/${p.id}/edit`} className="font-medium hover:underline">
                        {p.name}
                      </Link>
                    ) : (
                      <span className="font-medium">{p.name}</span>
                    )}
                    <span className="text-xs tabular-nums text-ink-soft">{formatPrice(p.priceCents)}</span>
                    {p.stock <= 0 && <Pill tone="soldout">Sold out</Pill>}
                    {!p.published && <Pill>Hidden</Pill>}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    <SavedBy p={p} names={names} />
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="flex items-center justify-end gap-1.5 font-medium tabular-nums">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="var(--color-wine)" aria-hidden="true">
                      <path d="M12 21s-7.5-4.7-9.7-9.2C.8 8.6 2.8 5 6.4 5c2.2 0 3.7 1.2 5.6 3.4C13.9 6.2 15.4 5 17.6 5c3.6 0 5.6 3.6 4.1 6.8C19.5 16.3 12 21 12 21z" />
                    </svg>
                    {p.customers}
                    <span className="sr-only">customer{p.customers === 1 ? "" : "s"} saved it</span>
                  </p>
                  <p className="text-[11px] text-ink-soft">{ago(p.lastSavedAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
