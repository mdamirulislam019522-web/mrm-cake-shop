import { D1Database } from '../types/env';

export interface OrderSummaryRow {
  id: string;
  order_number: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  district: string;
  area: string;
  delivery_date: string;
  delivery_time: string;
  payment_method: string;
  payment_status: string;
  coupon_code: string | null;
  subtotal: number;
  delivery_charge: number;
  discount: number;
  total: number;
  order_notes: string;
  internal_notes: string;
  order_status: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name_snapshot: string;
  product_slug_snapshot: string;
  variant_id: string | null;
  size: string;
  flavour: string;
  egg_type: string;
  unit_price_paisa: number;
  quantity: number;
  line_total_paisa: number;
}

export interface OrderStatusHistoryRow {
  id: string;
  order_id: string;
  previous_status: string | null;
  new_status: string;
  note: string;
  changed_by_admin_id: string | null;
  created_at: string;
}

export interface PaymentTransactionRow {
  id: string;
  order_id: string;
  payment_method: string;
  payment_status: string;
  transaction_reference: string;
  amount_paisa: number;
  verified_by_admin_id: string | null;
  verified_at: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface CustomRequestRow {
  id: string;
  customer_name: string;
  phone: string;
  cake_type: string;
  cake_size: string;
  flavour: string;
  egg_type: string;
  delivery_date: string;
  delivery_address: string;
  reference_image_url: string | null;
  special_instructions: string;
  internal_notes: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface CustomRequestNoteRow {
  id: string;
  custom_request_id: string;
  admin_id: string | null;
  note: string;
  created_at: string;
}

export class OrderRepository {
  constructor(private readonly db: D1Database) {}

  private buildOrderWhereClause(filters?: {
    search?: string;
    status?: string;
    date?: string;
  }): { whereSql: string; bindings: unknown[] } {
    const clauses: string[] = [];
    const bindings: unknown[] = [];

    if (filters?.status && filters.status !== 'All') {
      bindings.push(filters.status);
      clauses.push(`o.order_status = ?${bindings.length}`);
    }
    if (filters?.date) {
      const escapedDate = filters.date.replace(/[\\%_]/g, (c) => `\\${c}`);
      bindings.push(`${escapedDate}%`);
      clauses.push(`o.created_at LIKE ?${bindings.length} ESCAPE '\\'`);
    }
    if (filters?.search && filters.search.trim()) {
      const escapedSearch = filters.search.trim().replace(/[\\%_]/g, (c) => `\\${c}`);
      const term = `%${escapedSearch}%`;
      bindings.push(term);
      const idx = bindings.length;
      clauses.push(
        `(o.order_number LIKE ?${idx} ESCAPE '\\' OR c.phone LIKE ?${idx} ESCAPE '\\' OR c.full_name LIKE ?${idx} ESCAPE '\\')`
      );
    }

    return {
      whereSql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
      bindings,
    };
  }

  async listOrders(filters?: {
    search?: string;
    status?: string;
    date?: string;
    limit?: number;
    offset?: number;
  }): Promise<OrderSummaryRow[]> {
    const { whereSql, bindings } = this.buildOrderWhereClause(filters);
    bindings.push(filters?.limit ?? 100);
    const limitIdx = bindings.length;
    bindings.push(filters?.offset ?? 0);
    const offsetIdx = bindings.length;

    const res = await this.db
      .prepare(
        `SELECT
           o.id, o.order_number, o.customer_id, c.full_name AS customer_name, c.phone AS customer_phone,
           o.delivery_address, o.district, o.area, o.delivery_date, o.delivery_time,
           o.payment_method, o.payment_status, o.coupon_code,
           o.subtotal, o.delivery_charge, o.discount, o.total,
           o.order_notes, o.internal_notes, o.order_status, o.created_at, o.updated_at
         FROM orders o
         INNER JOIN customers c ON c.id = o.customer_id
         ${whereSql}
         ORDER BY o.created_at DESC
         LIMIT ?${limitIdx} OFFSET ?${offsetIdx}`
      )
      .bind(...bindings)
      .all<OrderSummaryRow>();

    return res.results;
  }

  async countOrders(filters?: {
    search?: string;
    status?: string;
    date?: string;
  }): Promise<number> {
    const { whereSql, bindings } = this.buildOrderWhereClause(filters);
    const row = await this.db
      .prepare(
        `SELECT COUNT(*) AS total
         FROM orders o
         INNER JOIN customers c ON c.id = o.customer_id
         ${whereSql}`
      )
      .bind(...bindings)
      .first<{ total: number }>();
    return Number(row?.total ?? 0);
  }

  async findOrderById(id: string): Promise<OrderSummaryRow | null> {
    return this.db
      .prepare(
        `SELECT
           o.id, o.order_number, o.customer_id, c.full_name AS customer_name, c.phone AS customer_phone,
           o.delivery_address, o.district, o.area, o.delivery_date, o.delivery_time,
           o.payment_method, o.payment_status, o.coupon_code,
           o.subtotal, o.delivery_charge, o.discount, o.total,
           o.order_notes, o.internal_notes, o.order_status, o.created_at, o.updated_at
         FROM orders o
         INNER JOIN customers c ON c.id = o.customer_id
         WHERE o.id = ?1
         LIMIT 1`
      )
      .bind(id)
      .first<OrderSummaryRow>();
  }

  async findOrderByNumberAndPhone(orderNumber: string, phone: string): Promise<OrderSummaryRow | null> {
    return this.db
      .prepare(
        `SELECT
           o.id, o.order_number, o.customer_id, c.full_name AS customer_name, c.phone AS customer_phone,
           o.delivery_address, o.district, o.area, o.delivery_date, o.delivery_time,
           o.payment_method, o.payment_status, o.coupon_code,
           o.subtotal, o.delivery_charge, o.discount, o.total,
           o.order_notes, o.internal_notes, o.order_status, o.created_at, o.updated_at
         FROM orders o
         INNER JOIN customers c ON c.id = o.customer_id
         WHERE UPPER(o.order_number) = UPPER(?1) AND c.phone = ?2
         LIMIT 1`
      )
      .bind(orderNumber.trim(), phone.trim())
      .first<OrderSummaryRow>();
  }

  async findByIdempotencyKey(key: string): Promise<OrderSummaryRow | null> {
    return this.db
      .prepare(
        `SELECT
           o.id, o.order_number, o.customer_id, c.full_name AS customer_name, c.phone AS customer_phone,
           o.delivery_address, o.district, o.area, o.delivery_date, o.delivery_time,
           o.payment_method, o.payment_status, o.coupon_code,
           o.subtotal, o.delivery_charge, o.discount, o.total,
           o.order_notes, o.internal_notes, o.order_status, o.created_at, o.updated_at
         FROM orders o
         INNER JOIN customers c ON c.id = o.customer_id
         WHERE o.idempotency_key = ?1
         LIMIT 1`
      )
      .bind(key)
      .first<OrderSummaryRow>();
  }

  async listOrderItems(orderId: string): Promise<OrderItemRow[]> {
    const res = await this.db
      .prepare('SELECT * FROM order_items WHERE order_id = ?1 ORDER BY created_at ASC')
      .bind(orderId)
      .all<OrderItemRow>();
    return res.results;
  }

  async listOrderStatusHistory(orderId: string): Promise<OrderStatusHistoryRow[]> {
    const res = await this.db
      .prepare('SELECT * FROM order_status_history WHERE order_id = ?1 ORDER BY created_at DESC')
      .bind(orderId)
      .all<OrderStatusHistoryRow>();
    return res.results;
  }

  async listPaymentTransactions(orderId: string): Promise<PaymentTransactionRow[]> {
    const res = await this.db
      .prepare('SELECT * FROM payment_transactions WHERE order_id = ?1 ORDER BY created_at DESC')
      .bind(orderId)
      .all<PaymentTransactionRow>();
    return res.results;
  }

  async getDashboardAnalytics(todayPrefix: string, dateFrom?: string, dateTo?: string) {
    const clauses: string[] = [];
    const bindings: unknown[] = [];

    if (dateFrom) {
      bindings.push(dateFrom);
      clauses.push(`created_at >= ?${bindings.length}`);
    }
    if (dateTo) {
      bindings.push(`${dateTo}T23:59:59.999Z`);
      clauses.push(`created_at <= ?${bindings.length}`);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

    // Business rule: Revenue counts ONLY Delivered orders with Paid status
    const totals = await this.db
      .prepare(
        `SELECT
           COUNT(*) AS total_orders,
           SUM(CASE WHEN order_status = 'Pending' THEN 1 ELSE 0 END) AS pending_orders,
           SUM(CASE WHEN order_status = 'Confirmed' THEN 1 ELSE 0 END) AS confirmed_orders,
           SUM(CASE WHEN order_status = 'Delivered' THEN 1 ELSE 0 END) AS delivered_orders,
           COALESCE(SUM(CASE WHEN order_status = 'Delivered' AND payment_status = 'Paid' THEN total ELSE 0 END), 0) AS total_revenue_paisa
         FROM orders
         ${whereSql}`
      )
      .bind(...bindings)
      .first<{
        total_orders: number;
        pending_orders: number | null;
        confirmed_orders: number | null;
        delivered_orders: number | null;
        total_revenue_paisa: number;
      }>();

    const todayRow = await this.db
      .prepare('SELECT COUNT(*) AS today_orders FROM orders WHERE created_at LIKE ?1')
      .bind(`${todayPrefix}%`)
      .first<{ today_orders: number }>();

    const topCakes = await this.db
      .prepare(
        `SELECT
           oi.product_name_snapshot AS name,
           oi.product_slug_snapshot AS slug,
           SUM(oi.quantity) AS units_sold,
           SUM(oi.line_total_paisa) AS gross_paisa
         FROM order_items oi
         INNER JOIN orders o ON o.id = oi.order_id
         WHERE o.order_status != 'Cancelled'
         GROUP BY oi.product_name_snapshot, oi.product_slug_snapshot
         ORDER BY units_sold DESC
         LIMIT 5`
      )
      .all<{ name: string; slug: string; units_sold: number; gross_paisa: number }>();

    return {
      totalOrders: Number(totals?.total_orders ?? 0),
      todayOrders: Number(todayRow?.today_orders ?? 0),
      pendingOrders: Number(totals?.pending_orders ?? 0),
      confirmedOrders: Number(totals?.confirmed_orders ?? 0),
      deliveredOrders: Number(totals?.delivered_orders ?? 0),
      totalRevenuePaisa: Number(totals?.total_revenue_paisa ?? 0),
      bestsellingCakes: topCakes.results,
    };
  }

  async countOrdersByStatus(): Promise<{ status: string; count: number }[]> {
    const res = await this.db
      .prepare('SELECT order_status AS status, COUNT(*) AS count FROM orders GROUP BY order_status')
      .all<{ status: string; count: number }>();
    return res.results;
  }

  async listCustomRequests(limit = 50): Promise<CustomRequestRow[]> {
    const res = await this.db
      .prepare(
        `SELECT * FROM custom_requests
         ORDER BY created_at DESC
         LIMIT ?1`
      )
      .bind(limit)
      .all<CustomRequestRow>();
    return res.results;
  }

  async findCustomRequestById(id: string): Promise<CustomRequestRow | null> {
    return this.db
      .prepare('SELECT * FROM custom_requests WHERE id = ?1 LIMIT 1')
      .bind(id)
      .first<CustomRequestRow>();
  }

  async listCustomRequestNotes(requestId: string): Promise<CustomRequestNoteRow[]> {
    const res = await this.db
      .prepare('SELECT * FROM custom_request_notes WHERE custom_request_id = ?1 ORDER BY created_at DESC')
      .bind(requestId)
      .all<CustomRequestNoteRow>();
    return res.results;
  }

  async countPendingCustomRequests(): Promise<number> {
    const row = await this.db
      .prepare("SELECT COUNT(*) AS total FROM custom_requests WHERE status IN ('New', 'Reviewing', 'Quoted')")
      .first<{ total: number }>();
    return Number(row?.total ?? 0);
  }
}
