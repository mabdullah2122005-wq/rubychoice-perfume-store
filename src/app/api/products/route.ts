import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { buildOrderBy, buildWhere, cardSelect, parseShopQuery } from "@/lib/product-query";

const PAGE_SIZE = 12;

// Product list for infinite scroll + search suggestions. Accepts the same
// filters as the /shop pages (see lib/product-query.ts).
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const query = parseShopQuery(params);
    const page = Math.max(1, Math.min(100, Number(params.get("page")) || 1));
    const pageSize = Math.max(1, Math.min(PAGE_SIZE, Number(params.get("limit")) || PAGE_SIZE));
    const list = (where: ReturnType<typeof buildWhere>) =>
      Promise.all([
        db.product.findMany({
          where,
          orderBy: buildOrderBy(query.sort),
          select: cardSelect,
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        db.product.count({ where }),
      ]);

    let [products, total] = await list(buildWhere(query));
    // A search where not every word matches ("panty for girls") falls back
    // to products matching any of its words, instead of an empty page.
    if (total === 0 && query.q) [products, total] = await list(buildWhere(query, { looseSearch: true }));

    return NextResponse.json(
      {
        products,
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
      // Same answer for everyone: let the CDN serve repeat filter / search /
      // scroll requests instantly. Stock is at most a minute behind here;
      // checkout always re-checks it.
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600" } }
    );
  } catch (error) {
    console.error("products list failed:", error);
    return jsonError("Could not load products.", 500);
  }
}
