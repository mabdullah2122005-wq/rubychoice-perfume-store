import { NextResponse } from "next/server";
import { getActiveAutoDiscounts } from "@/lib/pricing";

// Public: the automatic discounts running right now, so the cart can show
// savings and "add 1 more" hints. Display only; checkout re-prices on the
// server. Cached briefly at the edge.
export async function GET() {
  try {
    const rules = await getActiveAutoDiscounts();
    return NextResponse.json(
      { rules },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } }
    );
  } catch (error) {
    console.error("auto discounts fetch failed:", error);
    return NextResponse.json({ rules: [] });
  }
}
