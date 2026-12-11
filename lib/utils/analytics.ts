import { SIZES, type Order, type OrderStatus, type Product, type Size } from "@/types";

const REVENUE_STATUSES: OrderStatus[] = ["confirmed", "shipped", "delivered"];

export function isRevenueOrder(order: Order): boolean {
  return REVENUE_STATUSES.includes(order.status);
}

export interface DashboardStats {
  revenue: number;
  revenueOrders: number;
  averageOrderValue: number;
  byStatus: Record<OrderStatus, number>;
  totalOrders: number;
}

export function computeStats(orders: Order[]): DashboardStats {
  const byStatus: Record<OrderStatus, number> = { pending: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 };
  let revenue = 0;
  let revenueOrders = 0;
  for (const order of orders) {
    byStatus[order.status] += 1;
    if (isRevenueOrder(order)) {
      revenue += order.total;
      revenueOrders += 1;
    }
  }
  return {
    revenue,
    revenueOrders,
    averageOrderValue: revenueOrders ? Math.round(revenue / revenueOrders) : 0,
    byStatus,
    totalOrders: orders.length,
  };
}

export interface BestSeller {
  productId: string;
  name: Order["items"][number]["name"];
  image: string;
  quantity: number;
  revenue: number;
}

/** Top products by units sold, excluding cancelled orders. */
export function bestSellers(orders: Order[], limit = 5): BestSeller[] {
  const map = new Map<string, BestSeller>();
  for (const order of orders) {
    if (order.status === "cancelled") continue;
    for (const item of order.items) {
      const entry = map.get(item.productId) ?? {
        productId: item.productId,
        name: item.name,
        image: item.image,
        quantity: 0,
        revenue: 0,
      };
      entry.quantity += item.quantity;
      entry.revenue += item.quantity * item.price;
      map.set(item.productId, entry);
    }
  }
  return [...map.values()].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue).slice(0, limit);
}

export interface LowStockAlert {
  product: Product;
  sizes: Array<{ size: Size; count: number }>;
}

export function lowStockAlerts(products: Product[], threshold: number): LowStockAlert[] {
  return products
    .filter((p) => p.isActive)
    .map((product) => ({
      product,
      sizes: SIZES.filter((s) => product.stock[s] <= threshold).map((size) => ({ size, count: product.stock[size] })),
    }))
    .filter((a) => a.sizes.length > 0)
    .sort((a, b) => a.sizes.reduce((s, x) => s + x.count, 0) - b.sizes.reduce((s, x) => s + x.count, 0));
}

export interface RevenuePoint {
  /** YYYY-MM-DD (local) */
  date: string;
  revenue: number;
  orders: number;
}

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Daily revenue (confirmed + delivered) for the last `days` days including today. */
export function revenueSeries(orders: Order[], days = 30): RevenuePoint[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const points: RevenuePoint[] = [];
  const index = new Map<string, RevenuePoint>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const point = { date: localDateKey(d), revenue: 0, orders: 0 };
    points.push(point);
    index.set(point.date, point);
  }
  for (const order of orders) {
    if (!isRevenueOrder(order)) continue;
    const point = index.get(localDateKey(new Date(order.createdAt)));
    if (point) {
      point.revenue += order.total;
      point.orders += 1;
    }
  }
  return points;
}
