// Which products earn a place on the homepage, and in what order. Pure rules,
// shared by the homepage and the admin product form (so the form can say why a
// ticked piece is missing).
//
// Six rows: pyjama sets, the lingerie edit (everything except nightwear), the
// other nightwear, new arrivals, fancy bras, and first layers (first bras and
// camisoles). Plus the one set whose card lies on the leopard banner.
// In-stock pieces only, so a piece that sells out gives its place to the next
// one by itself; and no piece shows twice.
import { parseStringList } from "./catalog";

/**
 * Left off the homepage whatever else is ticked: their photos show a name that
 * isn't ours. They stay in the shop. Remove a slug here once the product has
 * photos without the name.
 */
export const KEPT_OFF_HOMEPAGE: Record<string, string> = {
  "seamless-mid-rise-brief": "its photos show a Chanel name",
};

/** The store's strongest lingerie photos, best first: the order within the ticked pieces and within the rest. */
const LINGERIE_PICKS = [
  "plunge-push-up-bra",
  "high-waist-lace-side-brief",
  "everyday-moulded-bra",
  "full-support-minimiser-bra",
  "front-button-cotton-bra",
];

/**
 * The fancy bras row, in this order. Any other bra or set tagged "Lace" in
 * admin joins after these by itself.
 */
const FANCY_PICKS = [
  "lace-balconette-bra",
  "longline-lace-bralette",
  "geometric-lace-bra",
  "lace-front-cotton-bra",
];

/** The set the model wears on the leopard banner: its card is on the banner and nowhere else on the page. */
const BANNER_SET = "mesh-keyhole-bra-and-panty-set";

export const HOME_ROW_SIZE = 8;

/** The lingerie row is called "best sellers" only once this many pieces have each really sold this often. */
const BEST_SELLERS_NEEDED = 8;
const SALES_EACH = 3;

export const CAMISOLES = "Camisoles & Slips";

type Pick = {
  id: string;
  slug: string;
  category: string;
  style: string;
  tags: unknown;
  stock: number;
  priceCents: number;
  featured: boolean;
  createdAt: Date;
};

/**
 * The homepage rows. `unitsSold` = pieces sold per product id (cancelled
 * orders left out).
 * - New arrivals: the newest pieces of any kind. They leave the other rows
 *   until newer ones push them out.
 * - Lingerie: ticked in admin ("Show on the homepage"), then LINGERIE_PICKS,
 *   then the dearest. Once enough pieces have sold, the best sellers lead, and
 *   then a new best seller stays here instead of in new arrivals.
 * - Pyjama sets and the other nightwear: ticked first, then the dearest.
 * - Fancy bras: FANCY_PICKS, then every other bra or set tagged "lace". They
 *   show only here.
 * - Banner set: BANNER_SET while it is in stock, else null (then the banner
 *   hides).
 * - First layers: every first bra (tag "teen") and camisole or slip. They show
 *   only here. A sold-out camisole stays, last, with its "Notify me": there are
 *   so few that the row would otherwise lose camisoles altogether.
 */
export function homeRows<T extends Pick>(products: T[], unitsSold: Record<string, number>) {
  const allowed = products.filter((p) => !(p.slug in KEPT_OFF_HOMEPAGE));
  const isFirstLayer = (p: T) => p.category === CAMISOLES || parseStringList(p.tags).includes("teen");
  const isFancy = (p: T) =>
    !isFirstLayer(p) &&
    (FANCY_PICKS.includes(p.slug) ||
      ((p.category === "Bras" || p.category === "Bra & Panty Sets") && parseStringList(p.tags).includes("lace")));
  const bannerSet = allowed.find((p) => p.slug === BANNER_SET && p.stock > 0) ?? null;
  const inStockOnly = allowed.filter((p) => p.stock > 0 && p !== bannerSet);
  const shown = inStockOnly.filter((p) => !isFirstLayer(p) && !isFancy(p));
  const rankIn = (picks: string[], p: T) => {
    const i = picks.indexOf(p.slug);
    return i === -1 ? picks.length : i;
  };
  // A newly ticked piece that isn't in the list comes right after the listed ticked ones.
  const ticked = (a: T, b: T) => Number(b.featured) - Number(a.featured);
  const dearest = (a: T, b: T) => b.priceCents - a.priceCents || a.id.localeCompare(b.id);
  const sold = (p: T) => unitsSold[p.id] ?? 0;

  const row = (list: T[], order: (a: T, b: T) => number, not: T[] = []) =>
    list.filter((p) => !not.includes(p)).sort(order).slice(0, HOME_ROW_SIZE);
  const newest = (a: T, b: T) => b.createdAt.getTime() - a.createdAt.getTime() || a.id.localeCompare(b.id);

  const lingerieAll = shown.filter((p) => p.category !== "Nightwear");
  const bestSellers = lingerieAll.filter((p) => sold(p) >= SALES_EACH).length >= BEST_SELLERS_NEEDED;
  const mostSold = bestSellers ? row(lingerieAll, (a, b) => sold(b) - sold(a) || dearest(a, b)) : [];
  const newArrivals = row(shown, newest, mostSold);
  const lingerie = bestSellers
    ? mostSold
    : row(lingerieAll, (a, b) => ticked(a, b) || rankIn(LINGERIE_PICKS, a) - rankIn(LINGERIE_PICKS, b) || dearest(a, b), newArrivals);
  const nightwearRow = (pyjamas: boolean) =>
    row(
      shown.filter((p) => p.category === "Nightwear" && (p.style === "Pyjama Set") === pyjamas),
      (a, b) => ticked(a, b) || dearest(a, b),
      newArrivals
    );

  const inStock = (p: T) => Number(p.stock > 0);
  const layers = row(
    allowed.filter((p) => isFirstLayer(p) && (p.stock > 0 || p.category === CAMISOLES)),
    (a, b) => inStock(b) - inStock(a) || ticked(a, b) || dearest(a, b)
  );

  return {
    newArrivals,
    lingerie,
    bestSellers,
    pyjamas: nightwearRow(true),
    nightwear: nightwearRow(false),
    fancyBras: row(inStockOnly.filter(isFancy), (a, b) => rankIn(FANCY_PICKS, a) - rankIn(FANCY_PICKS, b) || newest(a, b)),
    bannerSet,
    firstLayers: layers.some(inStock) ? layers : [],
  };
}
