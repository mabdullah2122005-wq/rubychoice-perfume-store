import { db } from "./db";
import { getStoreSettings, storefrontClosed, type StoreSettingsData } from "./settings";
import { NEEDS_ACTION } from "./admin-utils";
import { getAnalytics, type Analytics } from "./admin-analytics";

// Admin home: the to-do list plus a 30-day sales snapshot (same numbers as
// /admin/analytics).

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
  analytics: Analytics;
};

export async function getDashboardData(): Promise<DashboardData> {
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
    published,
    total,
    lowStockProducts,
    recentOrders,
    recentMessages,
    analytics,
  ] = await Promise.all([
    getStoreSettings(),
    db.order.count({ where: { status: { in: NEEDS_ACTION } } }),
    db.order.count({ where: { status: "PENDING" } }),
    db.product.count({ where: { ...live, stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } } }),
    db.product.count({ where: { ...live, stock: { lte: 0 } } }),
    db.stockNotification.count({ where: { notifiedAt: null } }),
    db.contactMessage.count({ where: { createdAt: { gte: weekAgo } } }),
    db.review.count({ where: { rating: { lte: 3 }, createdAt: { gte: weekAgo } } }),
    db.product.count({ where: live }),
    db.product.count(),
    db.product.findMany({
      where: { ...live, stock: { lte: LOW_STOCK_THRESHOLD } },
      orderBy: { stock: "asc" },
      take: 6,
      select: { id: true, name: true, stock: true },
    }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, orderNumber: true, status: true, shippingName: true, city: true, totalCents: true, createdAt: true },
    }),
    db.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 4,
      select: { id: true, name: true, subject: true, message: true, createdAt: true },
    }),
    getAnalytics("30"),
  ]);

  return {
    settings,
    storeClosed: storefrontClosed(settings),
    todo: { needsAction, pending, lowStock, outOfStock, waitingForRestock, messagesThisWeek, lowReviews },
    catalog: { published, total },
    lowStockProducts,
    recentOrders,
    recentMessages,
    analytics,
  };
}
