// Stock codes (SKUs), server only.
//
//   product  BR012           category letters + running number in that category
//   piece    BR012-BLK-34B   + colour code + size code (one per size × colour)
//
// A product's code is given once (when it is first saved) and never changes,
// not even when its name or category changes, so labels, invoices and
// spreadsheets stay right. Colour codes are fixed per product the first time
// a colour gets one; a new colour never takes a code already used in that
// product. Codes are unique in the database (unique index), and new numbers are
// handed out one at a time (advisory lock), so two staff saving at once can't
// get the same one.
import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

export const CATEGORY_CODES: Record<string, string> = {
  Bras: "BR",
  Panties: "PN",
  "Bra & Panty Sets": "ST",
  Nightwear: "NW",
  Shapewear: "SW",
  "Camisoles & Slips": "CM",
};
const OTHER_CATEGORY = "RC";

/** Short colour codes for the shades the shop uses; others are made from the name. */
const COLOUR_CODES: Record<string, string> = {
  black: "BLK", white: "WHT", skin: "SKN", nude: "NUD", beige: "BEG", cream: "CRM", ivory: "IVR",
  champagne: "CHP", tan: "TAN", mocha: "MOC", brown: "BRN", taupe: "TAU", caramel: "CRL",
  red: "RED", ruby: "RBY", maroon: "MRN", wine: "WIN", pink: "PNK", "hot pink": "HPK", rose: "ROS",
  blush: "BLS", mauve: "MAV", peach: "PCH", coral: "COR", purple: "PRP", plum: "PLM", lavender: "LAV",
  lilac: "LIL", blue: "BLU", navy: "NVY", sky: "SKY", turquoise: "TRQ", teal: "TEL", slate: "SLT",
  green: "GRN", olive: "OLV", mint: "MNT", sage: "SAG", grey: "GRY", gray: "GRY", silver: "SLV",
  gold: "GLD", yellow: "YLW", orange: "ORG", leopard: "LEO", print: "PRT",
};

/** Three capital letters for a colour name ("Hot Pink" → "HPK", "Pista" → "PST"). */
export function colourCode(name: string): string {
  const clean = name.trim().toLowerCase();
  if (!clean) return "";
  if (COLOUR_CODES[clean]) return COLOUR_CODES[clean];
  const words = clean.replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "CLR";
  if (words.length > 1) return (words.map((w) => w[0]).join("") + words[words.length - 1].slice(1)).slice(0, 3).toUpperCase();
  const [w] = words;
  // First letter + the next consonants: "pista" → "PST".
  const rest = w.slice(1).replace(/[aeiou]/g, "");
  return (w[0] + rest + w.slice(1)).slice(0, 3).toUpperCase().padEnd(3, "X");
}

/** "34B" stays "34B", "Free Size" → "FS", "One Size" → "OS", "XXL" stays. */
export function sizeCode(size: string): string {
  const s = size.trim();
  if (!s || /^one size$/i.test(s)) return "OS";
  if (/^free size$/i.test(s)) return "FS";
  return s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "OS";
}

export function variantSku(productSku: string, colour: string, size: string): string {
  return [productSku, colour, sizeCode(size)].filter(Boolean).join("-");
}

/**
 * Gives the product a code if it has none, and every size × colour row
 * without one its own. Call inside the transaction that saved the product
 * (after saveVariantStock). Safe to call again: existing codes never change.
 */
export async function assignSkus(tx: Tx, productId: string): Promise<void> {
  // One SKU writer at a time across the whole shop.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(724351)`;
  const product = await tx.product.findUniqueOrThrow({
    where: { id: productId },
    select: { sku: true, category: true, variants: { select: { id: true, size: true, color: true, sku: true } } },
  });

  let sku = product.sku;
  if (!sku) {
    const prefix = CATEGORY_CODES[product.category] ?? OTHER_CATEGORY;
    const taken = await tx.product.findMany({ where: { sku: { startsWith: prefix } }, select: { sku: true } });
    const highest = taken.reduce((max, p) => {
      const m = p.sku?.match(new RegExp(`^${prefix}(\\d+)$`));
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0);
    sku = `${prefix}${String(highest + 1).padStart(3, "0")}`;
    await tx.product.update({ where: { id: productId }, data: { sku } });
  }

  // Colour codes already used by this product (from rows that have a SKU).
  const codeOf = new Map<string, string>();
  for (const v of product.variants) {
    if (!v.sku || !v.color) continue;
    const parts = v.sku.split("-");
    if (parts.length >= 3) codeOf.set(v.color, parts[1]);
  }
  const used = new Set(codeOf.values());
  const colourFor = (color: string) => {
    if (!color) return "";
    const known = codeOf.get(color);
    if (known) return known;
    const base = colourCode(color);
    let code = base;
    for (let i = 2; used.has(code); i++) code = `${base.slice(0, 2)}${i}`;
    codeOf.set(color, code);
    used.add(code);
    return code;
  };

  for (const v of product.variants) {
    const want = variantSku(sku, colourFor(v.color), v.size);
    if (v.sku === want) continue;
    if (v.sku && v.sku.startsWith(`${sku}-`)) continue; // keep codes once given
    await tx.productVariant.update({ where: { id: v.id }, data: { sku: want } });
  }
}

/** SKU of the piece bought (variant code, else the product's, else ""). */
export async function skuFor(
  client: Pick<Tx, "productVariant" | "product">,
  lines: { productId: string; size: string; color: string }[]
): Promise<string[]> {
  if (lines.length === 0) return [];
  const ids = [...new Set(lines.map((l) => l.productId))];
  const [variants, products] = await Promise.all([
    client.productVariant.findMany({ where: { productId: { in: ids } }, select: { productId: true, size: true, color: true, sku: true } }),
    client.product.findMany({ where: { id: { in: ids } }, select: { id: true, sku: true } }),
  ]);
  return lines.map((l) => {
    const v = variants.find((x) => x.productId === l.productId && x.size === l.size && x.color === l.color);
    return v?.sku ?? products.find((p) => p.id === l.productId)?.sku ?? "";
  });
}
