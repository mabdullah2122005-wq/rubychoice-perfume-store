// One-off production switch-over: perfume store → lingerie store.
// Upserts the lingerie catalog (prisma/lingerie-catalog.js) and HIDES every
// other product (published=false) — nothing is deleted, so it is reversible
// and old orders keep their product links.
//
//   node scripts/switch-catalog.mjs            # dry run: shows what would change
//   node scripts/switch-catalog.mjs --apply    # writes to DATABASE_URL
//
// To undo: set published=true on the old products in /admin/products.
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

const apply = process.argv.includes("--apply");
const db = new PrismaClient();
const rows = toPrismaRows();
const slugs = rows.map((r) => r.slug);

const existing = await db.product.findMany({ select: { slug: true, published: true } });
const toCreate = slugs.filter((s) => !existing.some((e) => e.slug === s));
const toUpdate = slugs.filter((s) => existing.some((e) => e.slug === s));
const toHide = existing.filter((e) => e.published && !slugs.includes(e.slug)).map((e) => e.slug);

console.log(`Target: ${new URL(process.env.DATABASE_URL).host}`);
console.log(`Create ${toCreate.length}, update ${toUpdate.length}, hide ${toHide.length}: ${toHide.join(", ") || "-"}`);

if (!apply) {
  console.log("Dry run only. Re-run with --apply to write.");
} else {
  for (const product of rows) {
    await db.product.upsert({ where: { slug: product.slug }, update: product, create: product });
  }
  const hidden = await db.product.updateMany({
    where: { slug: { in: toHide } },
    data: { published: false, featured: false },
  });
  console.log(`Done: ${rows.length} lingerie products live, ${hidden.count} hidden.`);
}
await db.$disconnect();
