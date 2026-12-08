import { NextRequest, NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { staffFor } from "@/lib/staff";
import { productCostSchema } from "@/lib/validation";
import { csrfGuard, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { actorOf, recordActivity } from "@/lib/activity";
import { formatPrice } from "@/lib/format";

// Cost prices (what the business pays per piece) for cost-of-goods profit.
// Not shown to shoppers; doesn't change selling prices.
export async function PATCH(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;
    const user = await staffFor("finance");
    if (!user) return jsonError("You don't have access to this.", 403);

    const parsed = productCostSchema.safeParse(await readJson(request));
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const before = await db.product.findMany({
      where: { id: { in: parsed.data.costs.map((c) => c.id) } },
      select: { id: true, name: true, costCents: true },
    });
    const changed = parsed.data.costs.filter((c) => {
      const old = before.find((p) => p.id === c.id);
      return old && old.costCents !== c.costCents;
    });
    await db.$transaction(changed.map((c) => db.product.update({ where: { id: c.id }, data: { costCents: c.costCents } })));

    if (changed.length) {
      after(() =>
        recordActivity({
          area: "finance",
          kind: "COSTS",
          notify: "money",
          quiet: true,
          title: `Cost prices updated for ${changed.length} product${changed.length === 1 ? "" : "s"}`,
          body: changed
            .slice(0, 15)
            .map((c) => {
              const old = before.find((p) => p.id === c.id)!;
              const fmt = (v: number | null) => (v === null ? "not set" : formatPrice(v));
              return `${old.name}: ${fmt(old.costCents)} → ${fmt(c.costCents)}`;
            })
            .join("\n"),
          href: "/admin/finance/settings#costs",
          actor: actorOf(user),
        })
      );
    }
    return NextResponse.json({ ok: true, updated: changed.length });
  } catch (error) {
    console.error("product costs failed:", error);
    return jsonError("Could not save the cost prices.", 500);
  }
}
