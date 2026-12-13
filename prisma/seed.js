// Seeds the admin account and the welcome coupon, plus (local databases only)
// the sample lingerie catalog. Prices are in paisa (1/100 PKR).
// Run with: npm run db:seed
const { readFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { hashSync } = require("bcryptjs");
const { toPrismaRows } = require("./lingerie-catalog");

// Minimal .env loader so `node prisma/seed.js` works without extra deps.
// Variables already set in the shell win (that's how a local DB is targeted).
function loadEnv() {
  const file = join(__dirname, "..", ".env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (match && !(match[1] in process.env)) process.env[match[1]] = match[2];
  }
}
loadEnv();

const db = new PrismaClient();

// The sample catalog is for a LOCAL test database only. On the live database
// it would add the sample products back and hide the real ones.
function isLocalDatabase() {
  try {
    const host = new URL(process.env.DATABASE_URL).hostname;
    return host === "localhost" || host === "127.0.0.1";
  } catch {
    return false;
  }
}

async function main() {
  // --- Sample catalog (idempotent by slug; local databases only) ---
  if (isLocalDatabase()) {
    const rows = toPrismaRows();
    for (const product of rows) {
      await db.product.upsert({
        where: { slug: product.slug },
        update: product,
        create: product,
      });
    }
    const hidden = await db.product.updateMany({
      where: { slug: { notIn: rows.map((r) => r.slug) }, published: true },
      data: { published: false, featured: false },
    });
    console.log(`Seeded ${rows.length} sample products; hid ${hidden.count} other product(s).`);
  } else {
    console.log("Skipped the sample products: they are only seeded into a local database. Real products are added in /admin/products.");
  }

  // --- Admin account ---
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "";
  if (adminEmail && adminPassword.length >= 10) {
    await db.user.upsert({
      where: { email: adminEmail },
      update: { role: "ADMIN" },
      create: {
        email: adminEmail,
        name: "Store Admin",
        role: "ADMIN",
        passwordHash: hashSync(adminPassword, 12),
      },
    });
    console.log(`Admin account ready: ${adminEmail}`);
  } else {
    console.warn(
      "SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD (min 10 chars) not set — no admin created."
    );
  }

  // Reviews are intentionally NOT seeded — only real customer reviews appear
  // on the store (customers can review with or without an account).

  // --- Welcome discount code (idempotent; admin can manage it at /admin/coupons) ---
  await db.coupon.upsert({
    where: { code: "WELCOME10" },
    update: {},
    create: {
      code: "WELCOME10",
      kind: "PERCENT",
      value: 10,
      minSubtotalCents: 150000, // Rs 1,500 minimum order
      active: true,
    },
  });
  console.log("Coupon WELCOME10 ready (10% off; existing settings are left unchanged).");
}

main()
  .then(() => db.$disconnect())
  .catch((error) => {
    console.error(error);
    return db.$disconnect().then(() => process.exit(1));
  });
