// Stock per size + colour (ProductVariant rows). Orders take from it, a
// cancelled order puts it back, and the product form sets it. After every
// change Product.stock (the total) and Product.soldOut (the sizes at 0) are
// worked out again, so the storefront only ever reads the Product row.
//
// Products saved before per-size stock existed have no variant rows: they
// keep one total in Product.stock (and any old hand-marked sold-out sizes)
// until they're edited in the back office.
//
// Every function here runs inside a transaction and locks the product rows
// first, so two orders for the same product can't both take the last piece.
import { Prisma } from "@prisma/client";
import { revalidateTag } from "next/cache";
import { ONE_SIZE, variantKey } from "./catalog";

type Tx = Prisma.TransactionClient;

export type StockLine = {
  productId: string;
  size: string;
  color: string;
  quantity: number;
  /** Shown to the shopper when it's short, e.g. "Lace Bra (Black · 34B)". */
  label: string;
};

/** Not enough stock for one line (strict mode only). */
export class OutOfStockError extends Error {
  constructor(
    public label: string,
    public available: number
  ) {
    super(`${label}: only ${available} left`);
  }
}

/** Order items → stock lines (items whose product was deleted are skipped). */
export function orderStockLines(
  items: { productId: string | null; size: string; color: string; quantity: number; name: string }[]
): StockLine[] {
  return items
    .filter((i): i is typeof i & { productId: string } => Boolean(i.productId))
    .map((i) => ({ productId: i.productId, size: i.size, color: i.color, quantity: i.quantity, label: i.name }));
}

async function lockProducts(tx: Tx, ids: string[]) {
  const sorted = [...new Set(ids)].sort();
  if (!sorted.length) return;
  // Sorted, so two transactions never wait on each other in a circle. NO KEY
  // UPDATE (not UPDATE): it still makes stock changes to one product wait for
  // each other, but doesn't clash with the light lock that inserting an order
  // line (foreign key to Product) takes — that clash deadlocked two checkouts.
  await tx.$queryRaw`SELECT id FROM "Product" WHERE id IN (${Prisma.join(sorted)}) ORDER BY id FOR NO KEY UPDATE`;
}

/** Recomputes Product.stock and Product.soldOut from the variant rows. */
async function syncProducts(tx: Tx, ids: string[]) {
  for (const id of new Set(ids)) {
    const rows = await tx.productVariant.findMany({ where: { productId: id }, select: { size: true, color: true, stock: true } });
    if (!rows.length) continue;
    await tx.product.update({
      where: { id },
      data: {
        stock: rows.reduce((sum, r) => sum + Math.max(0, r.stock), 0),
        soldOut: rows.filter((r) => r.stock <= 0).map((r) => variantKey(r.size, r.color)) as Prisma.InputJsonValue,
      },
    });
  }
}

/**
 * Pieces left for each line right now, or null when the product has no
 * per-size stock (use Product.stock). For checks before the order is placed;
 * takeStock() checks again under a lock.
 */
export async function availableFor(
  client: Pick<Tx, "productVariant">,
  lines: { productId: string; size: string; color: string }[]
): Promise<(number | null)[]> {
  const ids = [...new Set(lines.map((l) => l.productId))];
  const rows = await client.productVariant.findMany({ where: { productId: { in: ids } } });
  const tracked = new Set(rows.map((r) => r.productId));
  const byKey = new Map(rows.map((r) => [`${r.productId}:${variantKey(r.size, r.color)}`, r.stock]));
  return lines.map((l) => (tracked.has(l.productId) ? (byKey.get(`${l.productId}:${variantKey(l.size, l.color)}`) ?? 0) : null));
}

/**
 * Takes order lines out of stock. strict (checkout): throws OutOfStockError
 * when a line is short, so the transaction rolls back. Not strict (payment
 * already collected): takes what's there and never goes below 0.
 */
export async function takeStock(tx: Tx, lines: StockLine[], { strict }: { strict: boolean }): Promise<void> {
  const ids = [...new Set(lines.map((l) => l.productId))];
  if (!ids.length) return;
  await lockProducts(tx, ids);

  const rows = await tx.productVariant.findMany({ where: { productId: { in: ids } } });
  const tracked = new Set(rows.map((r) => r.productId));
  const rowByKey = new Map(rows.map((r) => [`${r.productId}:${variantKey(r.size, r.color)}`, r]));
  const legacyQty = new Map<string, { qty: number; label: string }>();

  for (const line of lines) {
    if (!tracked.has(line.productId)) {
      const prev = legacyQty.get(line.productId);
      legacyQty.set(line.productId, { qty: (prev?.qty ?? 0) + line.quantity, label: prev?.label ?? line.label.replace(/ \(.*\)$/, "") });
      continue;
    }
    const row = rowByKey.get(`${line.productId}:${variantKey(line.size, line.color)}`);
    const have = row?.stock ?? 0;
    if (have < line.quantity && strict) throw new OutOfStockError(line.label, Math.max(0, have));
    const take = Math.min(Math.max(0, have), line.quantity);
    if (row && take > 0) {
      row.stock -= take;
      await tx.productVariant.update({ where: { id: row.id }, data: { stock: row.stock } });
    }
  }

  if (legacyQty.size) {
    const products = await tx.product.findMany({ where: { id: { in: [...legacyQty.keys()] } }, select: { id: true, stock: true } });
    for (const p of products) {
      const { qty, label } = legacyQty.get(p.id)!;
      if (p.stock < qty && strict) throw new OutOfStockError(label, Math.max(0, p.stock));
      await tx.product.update({ where: { id: p.id }, data: { stock: Math.max(0, p.stock - qty) } });
    }
  }

  await syncProducts(tx, [...tracked]);
  refreshCachedPages();
}

/**
 * The shop pages are pre-built and cached (src/lib/catalog-cache.ts): mark
 * them stale so the new stock / sold-out sizes show. Next applies this when
 * the request finishes, i.e. after the transaction has committed, and the
 * pages are rebuilt in the background on their next visit.
 */
function refreshCachedPages(): void {
  try {
    revalidateTag("catalog", "max");
  } catch {
    // Outside a request (scripts, tests): there is no page cache to refresh.
  }
}

/**
 * Puts a cancelled order's lines back into stock. Returns the products that
 * were sold out and now aren't (for back-in-stock emails).
 */
export async function returnStock(tx: Tx, lines: StockLine[]): Promise<string[]> {
  const ids = [...new Set(lines.map((l) => l.productId))];
  if (!ids.length) return [];
  await lockProducts(tx, ids);

  const before = await tx.product.findMany({ where: { id: { in: ids } }, select: { id: true, stock: true } });
  const rows = await tx.productVariant.findMany({ where: { productId: { in: ids } } });
  const tracked = new Set(rows.map((r) => r.productId));
  const rowByKey = new Map(rows.map((r) => [`${r.productId}:${variantKey(r.size, r.color)}`, r]));

  for (const line of lines) {
    if (tracked.has(line.productId)) {
      // A size or colour removed since the order was placed has nowhere to go back to.
      const row = rowByKey.get(`${line.productId}:${variantKey(line.size, line.color)}`);
      if (!row) continue;
      row.stock = Math.max(0, row.stock) + line.quantity;
      await tx.productVariant.update({ where: { id: row.id }, data: { stock: row.stock } });
    } else if (before.some((p) => p.id === line.productId)) {
      await tx.product.update({ where: { id: line.productId }, data: { stock: { increment: line.quantity } } });
    }
  }
  await syncProducts(tx, [...tracked]);
  refreshCachedPages();

  const after = await tx.product.findMany({ where: { id: { in: ids } }, select: { id: true, stock: true } });
  return after.filter((p) => p.stock > 0 && (before.find((b) => b.id === p.id)?.stock ?? 0) <= 0).map((p) => p.id);
}

export type VariantStockInput = {
  size: string;
  color: string;
  stock: number;
  /** The number the form loaded. If an order changed it since, the difference is applied instead. */
  was?: number | null;
};

/** True when the product keeps stock per size (has variant rows). */
export async function tracksVariants(client: Pick<Tx, "productVariant">, productId: string): Promise<boolean> {
  return (await client.productVariant.count({ where: { productId } })) > 0;
}

/**
 * Saves the stock grid from the product form: one row per size × colour
 * (missing cells keep their number, or 0 when new), rows for removed sizes or
 * colours are deleted, then the total and sold-out list are worked out.
 */
export async function saveVariantStock(
  tx: Tx,
  productId: string,
  sizes: string[],
  colors: string[],
  inputs: VariantStockInput[]
): Promise<void> {
  await lockProducts(tx, [productId]);
  const sizeList = sizes.length ? sizes : [ONE_SIZE];
  const colorList = colors.length ? colors : [""];
  const existing = await tx.productVariant.findMany({ where: { productId } });
  const rowByKey = new Map(existing.map((r) => [variantKey(r.size, r.color), r]));
  const inputByKey = new Map(inputs.map((i) => [variantKey(i.size, i.color), i]));
  const keep = new Set<string>();

  for (const size of sizeList) {
    for (const color of colorList) {
      const key = variantKey(size, color);
      keep.add(key);
      const row = rowByKey.get(key);
      const input = inputByKey.get(key);
      const stock = !input
        ? (row?.stock ?? 0)
        : row && input.was !== undefined && input.was !== null
          ? Math.max(0, row.stock + (input.stock - input.was))
          : input.stock;
      if (!row) await tx.productVariant.create({ data: { productId, size, color, stock } });
      else if (row.stock !== stock) await tx.productVariant.update({ where: { id: row.id }, data: { stock } });
    }
  }
  const gone = existing.filter((r) => !keep.has(variantKey(r.size, r.color))).map((r) => r.id);
  if (gone.length) await tx.productVariant.deleteMany({ where: { id: { in: gone } } });
  await syncProducts(tx, [productId]);
}
