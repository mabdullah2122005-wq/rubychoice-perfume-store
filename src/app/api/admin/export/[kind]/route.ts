import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { can, getBackOfficeUser, type Area } from "@/lib/staff";
import { jsonError } from "@/lib/http";
import { formatOrderNumber } from "@/lib/format";
import { PKT_OFFSET, csvResponse, rupees, tagsOf, toCsv, waNumber } from "@/lib/admin-utils";
import { channelOf } from "@/lib/attribution";
import { filterCustomers, getCustomers, ordersFilter, unitsSoldSince, waitingByProduct, type SearchParams } from "@/lib/admin-data";

// Back-office CSV downloads (open in Excel / Google Sheets, or upload as an
// ad audience). Read-only GETs for the owner and staff with the matching area.

// Which back-office areas may download each file.
const EXPORT_AREAS: Record<string, Area[]> = {
  orders: ["orders"],
  customers: ["customers", "marketing"],
  audience: ["customers", "marketing"],
  subscribers: ["customers", "marketing"],
  inventory: ["products"],
};

const pkTime = (d: Date | null) => (d ? new Date(d.getTime() + PKT_OFFSET).toISOString().slice(0, 16).replace("T", " ") : "");
const stamp = () => pkTime(new Date()).slice(0, 10);

function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  return { fn: parts[0] ?? "", ln: parts.slice(1).join(" ") };
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const user = await getBackOfficeUser();
  const areas = Object.hasOwn(EXPORT_AREAS, kind) ? EXPORT_AREAS[kind] : [];
  const allowed = areas.some((a) => can(user, a));
  if (!allowed) return jsonError("You don't have access to this.", 403);
  const search: SearchParams = Object.fromEntries(request.nextUrl.searchParams);

  if (kind === "orders") {
    const { where } = ordersFilter(search);
    const orders = await db.order.findMany({ where, orderBy: { createdAt: "desc" }, include: { items: true }, take: 20_000 });
    const rows = orders.map((o) => {
      const subtotal = o.items.reduce((s, i) => s + i.priceCents * i.quantity, 0);
      return [
        formatOrderNumber(o.orderNumber),
        pkTime(o.createdAt),
        o.status,
        o.paymentMethod,
        o.shippingName,
        o.email,
        o.phone,
        o.addressLine1,
        o.addressLine2 ?? "",
        o.city,
        o.province ?? "",
        o.postalCode,
        o.items.map((i) => `${i.name} x${i.quantity}`).join("; "),
        o.items.map((i) => (i.sku ? `${i.sku} x${i.quantity}` : "")).filter(Boolean).join("; "),
        o.items.reduce((s, i) => s + i.quantity, 0),
        rupees(subtotal),
        rupees(o.discountCents),
        o.couponCode ?? "",
        rupees(o.shippingCents),
        rupees(o.totalCents),
        o.paymentMethod === "COD" && o.status !== "CANCELLED" ? rupees(o.totalCents) : 0,
        o.courierName ?? "",
        o.trackingNumber ?? "",
        o.autoDiscountName ?? "",
        o.customerNote,
        tagsOf(o.tags).join(", "),
        channelOf(o),
        o.utmCampaign ?? "",
      ];
    });
    return csvResponse(
      `orders-${stamp()}.csv`,
      toCsv(
        ["Order", "Date (PKT)", "Status", "Payment", "Name", "Email", "Phone", "Address", "Address 2", "City", "Province", "Postal code", "Items", "SKUs", "Units", "Subtotal (Rs)", "Discount (Rs)", "Coupon", "Shipping (Rs)", "Total (Rs)", "COD amount (Rs)", "Courier", "Tracking", "Automatic discount", "Customer note", "Tags", "Channel", "Campaign"],
        rows
      )
    );
  }

  if (kind === "customers") {
    const { list } = filterCustomers(await getCustomers(), search);
    return csvResponse(
      `customers-${stamp()}.csv`,
      toCsv(
        ["Name", "Email", "Phone", "City", "Province", "Orders", "Total spent (Rs)", "First order", "Last order", "Account", "Subscriber"],
        list.map((c) => [c.name, c.email, c.phone, c.city, c.province, c.orders, rupees(c.spentCents), pkTime(c.firstOrder).slice(0, 10), pkTime(c.lastOrder).slice(0, 10), c.registered ? "yes" : "no", c.subscribed ? "yes" : "no"])
      )
    );
  }

  // Customer list in the column format Meta, Google and TikTok accept for
  // custom / lookalike audiences ("value" = lifetime spend, for value-based lookalikes).
  if (kind === "audience") {
    const buyers = (await getCustomers()).filter((c) => c.orders > 0 || c.subscribed);
    return csvResponse(
      `ad-audience-${stamp()}.csv`,
      toCsv(
        ["email", "phone", "fn", "ln", "ct", "st", "country", "value"],
        buyers.map((c) => {
          const { fn, ln } = splitName(c.name);
          const phone = waNumber(c.phone);
          return [c.email, phone ? `+${phone}` : "", fn, ln, c.city, c.province, "PK", rupees(c.spentCents)];
        })
      )
    );
  }

  if (kind === "subscribers") {
    const subs = await db.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" } });
    return csvResponse(`subscribers-${stamp()}.csv`, toCsv(["Email", "Subscribed (PKT)"], subs.map((s) => [s.email, pkTime(s.createdAt)])));
  }

  if (kind === "inventory") {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [products, sold, waiting] = await Promise.all([
      db.product.findMany({
        orderBy: [{ published: "desc" }, { stock: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          sku: true,
          category: true,
          priceCents: true,
          stock: true,
          published: true,
          variants: { select: { sku: true, size: true, color: true, stock: true }, orderBy: [{ color: "asc" }, { size: "asc" }] },
        },
      }),
      unitsSoldSince(since),
      waitingByProduct(),
    ]);
    // One row per product, then one indented row per size × colour (its own SKU),
    // so the file works both as a summary and as a stock-count sheet.
    const rows: (string | number)[][] = [];
    for (const p of products) {
      rows.push([p.sku ?? "", p.name, "", "", p.slug, p.category, rupees(p.priceCents), p.stock, sold.get(p.id) ?? 0, waiting.get(p.id) ?? 0, p.published ? "live" : "hidden"]);
      for (const v of p.variants) rows.push([v.sku ?? "", `  ${p.name}`, v.color, v.size, "", "", "", v.stock, "", "", ""]);
    }
    return csvResponse(
      `inventory-${stamp()}.csv`,
      toCsv(["SKU", "Product", "Colour", "Size", "Slug", "Category", "Price (Rs)", "Stock", "Sold last 30 days", "Waiting for restock", "Status"], rows)
    );
  }

  return jsonError("Unknown export.", 404);
}
