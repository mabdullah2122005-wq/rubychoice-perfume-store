// Production update for the photo refresh (premium redesign):
//  - existing lingerie products: updates ONLY `image` and `colors` (plus the
//    corrected copy for the products listed in COPY_FIXES). Price, stock,
//    tags, featured, published and every admin edit are left alone.
//  - catalog products missing from the database (new ones) are created.
//  - the homepage cache is tagged "catalog"; it refreshes within 60 seconds.
//
//   node scripts/apply-photos.mjs            # dry run: shows what would change
//   node scripts/apply-photos.mjs --apply    # writes to DATABASE_URL
//
// Requires the photos to be deployed first (public/products/lingerie-photos/).
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";

const require = createRequire(import.meta.url);
if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}
const { PrismaClient } = require("@prisma/client");
const { toPrismaRows } = require("../prisma/lingerie-catalog.js");

// Products whose copy changed to match the new photos (applied along with
// their image/colour update).
const COPY_FIXES = new Set(["cotton-pyjama-set"]);

const apply = process.argv.includes("--apply");
const db = new PrismaClient();
const rows = toPrismaRows();
const existing = await db.product.findMany({ select: { slug: true, image: true, colors: true } });
const bySlug = new Map(existing.map((p) => [p.slug, p]));

// jsonb doesn't keep key order, so compare colours field by field.
const colorKey = (colors) =>
  JSON.stringify((Array.isArray(colors) ? colors : []).map((c) => [c?.name, c?.hex, c?.image]));

const toCreate = rows.filter((r) => !bySlug.has(r.slug));
const toUpdate = rows.filter((r) => {
  const cur = bySlug.get(r.slug);
  return cur && (cur.image !== r.image || colorKey(cur.colors) !== colorKey(r.colors));
});

console.log(`Target: ${new URL(process.env.DATABASE_URL).host}`);
console.log(`Create ${toCreate.length}: ${toCreate.map((r) => r.slug).join(", ") || "-"}`);
console.log(`Update images/colours on ${toUpdate.length}: ${toUpdate.map((r) => r.slug).join(", ") || "-"}`);

if (!apply) {
  console.log("Dry run only. Re-run with --apply to write.");
} else {
  for (const r of toUpdate) {
    const data = { image: r.image, colors: r.colors };
    if (COPY_FIXES.has(r.slug)) Object.assign(data, { description: r.description, features: r.features });
    await db.product.update({ where: { slug: r.slug }, data });
  }
  for (const r of toCreate) await db.product.create({ data: r });
  console.log(`Done: ${toUpdate.length} updated, ${toCreate.length} created.`);
}
await db.$disconnect();
