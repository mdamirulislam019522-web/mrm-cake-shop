import { OrderRepository } from '../repositories/order.repository';
import { ProductRepository } from '../repositories/product.repository';
import { AuditService } from './audit.service';

export class AdminDashboardService {
  constructor(
    private readonly productRepo: ProductRepository,
    private readonly orderRepo: OrderRepository,
    private readonly auditService: AuditService
  ) {}

  async getSummary(filters?: { dateFrom?: string; dateTo?: string }) {
    const todayPrefix = new Date().toISOString().slice(0, 10);

    const [
      productStats,
      analytics,
      statusBreakdown,
      pendingCustomRequests,
      recentOrders,
      recentAuditLogs,
    ] = await Promise.all([
      this.productRepo.countStats(),
      this.orderRepo.getDashboardAnalytics(todayPrefix, filters?.dateFrom, filters?.dateTo),
      this.orderRepo.countOrdersByStatus(),
      this.orderRepo.countPendingCustomRequests(),
      this.orderRepo.listOrders({ limit: 8 }),
      this.auditService.listRecent(10),
    ]);

    return {
      metrics: {
        totalOrders: analytics.totalOrders,
        todayOrders: analytics.todayOrders,
        pendingOrders: analytics.pendingOrders,
        confirmedOrders: analytics.confirmedOrders,
        deliveredOrders: analytics.deliveredOrders,
        totalRevenuePaisa: analytics.totalRevenuePaisa,
        totalProducts: productStats.totalProducts,
        activeProducts: productStats.activeProducts,
        pendingCustomRequests,
      },
      statusBreakdown,
      bestsellingCakes: analytics.bestsellingCakes,
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.order_number,
        customerName: o.customer_name,
        customerPhone: o.customer_phone,
        totalPaisa: o.total,
        paymentMethod: o.payment_method,
        paymentStatus: o.payment_status,
        orderStatus: o.order_status,
        deliveryDate: o.delivery_date,
        createdAt: o.created_at,
      })),
      recentAuditLogs,
    };
  }
}
