// Which products earn a place on the homepage, and in what order. Pure rules,
// shared by the homepage and the admin product form (so the form can say why a
// ticked piece is missing).
//
// Two rows: the lingerie edit (everything except nightwear) and the nightwear
// row beside its campaign picture. Both show in-stock pieces only, so a piece
// that sells out gives its place to the next one by itself.

/**
 * Left off the homepage whatever else is ticked: their photos show a name that
 * isn't ours. They stay in the shop. Remove a slug here once the product has
 * photos without the name.
 */
export const KEPT_OFF_HOMEPAGE: Record<string, string> = {
  "seamless-mid-rise-brief": "its photos show a Chanel name",
  "longline-lace-bralette": "its straps show a Victoria's Secret name",
  "seamless-comfort-bralette": "its band says “Fashion” in large letters",
};

/** The store's strongest lingerie photos, best first: the order within the ticked pieces and within the rest. */
const LINGERIE_PICKS = [
  "lace-balconette-bra",
  "mesh-keyhole-bra-and-panty-set",
  "plunge-push-up-bra",
  "high-waist-lace-side-brief",
  "geometric-lace-bra",
  "everyday-moulded-bra",
  "full-support-minimiser-bra",
  "lace-front-cotton-bra",
  "front-button-cotton-bra",
];

export const HOME_ROW_SIZE = 8;

/** The lingerie row is called "best sellers" only once this many pieces have each really sold this often. */
const BEST_SELLERS_NEEDED = 8;
const SALES_EACH = 3;

type Pick = { id: string; slug: string; category: string; stock: number; priceCents: number; featured: boolean };

/**
 * The two homepage rows. `unitsSold` = pieces sold per product id (cancelled
 * orders left out). Until enough pieces have sold, lingerie goes: ticked in
 * admin ("Show on the homepage"), then LINGERIE_PICKS, then the dearest. After
 * that the best sellers lead. Nightwear: ticked first, then the dearest.
 */
export function homeRows<T extends Pick>(products: T[], unitsSold: Record<string, number>) {
  const shown = products.filter((p) => p.stock > 0 && !(p.slug in KEPT_OFF_HOMEPAGE));
  const pickRank = (p: T) => {
    const i = LINGERIE_PICKS.indexOf(p.slug);
    return i === -1 ? LINGERIE_PICKS.length : i;
  };
  // A newly ticked piece that isn't in the list comes right after the listed ticked ones.
  const ticked = (a: T, b: T) => Number(b.featured) - Number(a.featured);
  const dearest = (a: T, b: T) => b.priceCents - a.priceCents || a.id.localeCompare(b.id);
  const sold = (p: T) => unitsSold[p.id] ?? 0;

  const lingerieAll = shown.filter((p) => p.category !== "Nightwear");
  const bestSellers = lingerieAll.filter((p) => sold(p) >= SALES_EACH).length >= BEST_SELLERS_NEEDED;
  const lingerie = lingerieAll
    .sort((a, b) => (bestSellers ? sold(b) - sold(a) : 0) || ticked(a, b) || pickRank(a) - pickRank(b) || dearest(a, b))
    .slice(0, HOME_ROW_SIZE);
  const nightwear = shown
    .filter((p) => p.category === "Nightwear")
    .sort((a, b) => ticked(a, b) || dearest(a, b))
    .slice(0, HOME_ROW_SIZE);

  return { lingerie, nightwear, bestSellers };
}
