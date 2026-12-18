// One short code that changes whenever anything in the store's database
// changes. The admin (LiveRefresh.tsx) asks for it every few seconds and
// refreshes the open page only when it is different, so checking stays cheap.
import { db } from "./db";

/**
 * Postgres counts every row added, changed or removed per table, so the sum
 * covers everything (orders, hearts, messages, stock, settings…) without
 * listing it. Those counters can lag a few seconds behind a busy connection;
 * the newest dates of the busiest tables are added because they never lag.
 */
export async function adminPulse(): Promise<string> {
  const [row] = await db.$queryRaw<{ pulse: string }[]>`
    SELECT md5(concat_ws('|',
      (SELECT sum(n_tup_ins + n_tup_upd + n_tup_del) FROM pg_stat_user_tables WHERE schemaname = current_schema()),
      (SELECT max("updatedAt") FROM "Order"),
      (SELECT max("updatedAt") FROM "Product"),
      (SELECT max("updatedAt") FROM "CheckoutDraft"),
      (SELECT max("createdAt") FROM "ActivityEvent"),
      (SELECT max("createdAt") FROM "Favourite"),
      (SELECT max("createdAt") FROM "ContactMessage")
    )) AS pulse`;
  return row.pulse;
}
