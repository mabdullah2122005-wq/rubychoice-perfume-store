import { db } from "./db";
import { getStoreSettings, storefrontClosed, type StoreSettingsData } from "./settings";
import { NEEDS_ACTION } from "./admin-utils";
import { getAnalytics, type Analytics } from "./admin-analytics";
import { abandonedWhere } from "./checkout-drafts";
import { getCustomerWishlist, type CustomerWishlist } from "./favourites";
import type { Area } from "./staff";

export type HomeAccess = Record<Area | "owner", boolean>;

// Admin home: the to-do list plus a 30-day sales snapshot (same numbers as
// /admin/analytics). Staff only get the parts their areas allow; the rest
// isn't even queried.

const LOW_STOCK_THRESHOLD = 5;

export type DashboardData = {
  settings: StoreSettingsData;
  storeClosed: boolean;
  todo: {
    needsAction: number;
    pending: number;
    lowStock: number;
    outOfStock: number;
    waitingForRestock: number;
    messagesThisWeek: number;
    lowReviews: number;
    abandoned: number;
  };
  catalog: { published: number; total: number };
  lowStockProducts: { id: string; name: string; stock: number }[];
  recentOrders: {
    id: string;
    orderNumber: number;
    status: string;
    shippingName: string;
    city: string;
    totalCents: number;
    createdAt: Date;
  }[];
  recentMessages: { id: string; name: string; subject: string; message: string; createdAt: Date }[];
  analytics: Analytics | null;
  /** Products customers have hearted; null for staff without Products or Customers. */
  wishlist: CustomerWishlist | null;
};

export async function getDashboardData(can: HomeAccess): Promise<DashboardData> {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const live = { published: true };

  const [
    settings,
    needsAction,
    pending,
    lowStock,
    outOfStock,
    waitingForRestock,
    messagesThisWeek,
    lowReviews,
    abandoned,
    published,
    total,
    lowStockProducts,
    recentOrders,
    recentMessages,
    analytics,
    wishlist,
  ] = await Promise.all([
    getStoreSettings(),
    can.orders ? db.order.count({ where: { status: { in: NEEDS_ACTION } } }) : 0,
    can.orders ? db.order.count({ where: { status: "PENDING" } }) : 0,
    can.products ? db.product.count({ where: { ...live, stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } } }) : 0,
    can.products ? db.product.count({ where: { ...live, stock: { lte: 0 } } }) : 0,
    can.products ? db.stockNotification.count({ where: { notifiedAt: null } }) : 0,
    can.inbox ? db.contactMessage.count({ where: { createdAt: { gte: weekAgo } } }) : 0,
    can.reviews ? db.review.count({ where: { rating: { lte: 3 }, createdAt: { gte: weekAgo } } }) : 0,
    can.orders ? db.checkoutDraft.count({ where: { ...abandonedWhere(7), remindedAt: null } }) : 0,
    db.product.count({ where: live }),
    db.product.count(),
    !can.products ? [] : db.product.findMany({
      where: { ...live, stock: { lte: LOW_STOCK_THRESHOLD } },
      orderBy: { stock: "asc" },
      take: 6,
      select: { id: true, name: true, stock: true },
    }),
    !can.orders ? [] : db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, orderNumber: true, status: true, shippingName: true, city: true, totalCents: true, createdAt: true },
    }),
    !can.inbox ? [] : db.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 4,
      select: { id: true, name: true, subject: true, message: true, createdAt: true },
    }),
    can.analytics ? getAnalytics("30") : null,
    // Who saved what is customer data: names only with the Customers area.
    can.products || can.customers ? getCustomerWishlist({ names: can.customers }) : null,
  ]);

  return {
    settings,
    storeClosed: storefrontClosed(settings),
    todo: { needsAction, pending, lowStock, outOfStock, waitingForRestock, messagesThisWeek, lowReviews, abandoned },
    catalog: { published, total },
    lowStockProducts,
    recentOrders,
    recentMessages,
    analytics,
    wishlist,
  };
}
