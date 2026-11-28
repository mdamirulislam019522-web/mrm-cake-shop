import { D1Database } from '../types/env';

export interface CustomerDirectoryRow {
  id: string;
  full_name: string;
  phone: string;
  total_orders: number;
  completed_orders: number;
  latest_order_at: string | null;
}

export class CustomerRepository {
  constructor(private readonly db: D1Database) {}

  async listDirectory(search?: string): Promise<CustomerDirectoryRow[]> {
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      const res = await this.db
        .prepare(
          `SELECT
             c.id,
             c.full_name,
             c.phone,
             COUNT(o.id) AS total_orders,
             SUM(CASE WHEN o.order_status = 'Delivered' THEN 1 ELSE 0 END) AS completed_orders,
             MAX(o.created_at) AS latest_order_at
           FROM customers c
           INNER JOIN orders o ON o.customer_id = c.id
           WHERE c.full_name LIKE ?1 OR c.phone LIKE ?1
           GROUP BY c.id, c.full_name, c.phone
           ORDER BY latest_order_at DESC
           LIMIT 100`
        )
        .bind(term)
        .all<CustomerDirectoryRow>();
      return res.results;
    }

    const res = await this.db
      .prepare(
        `SELECT
           c.id,
           c.full_name,
           c.phone,
           COUNT(o.id) AS total_orders,
           SUM(CASE WHEN o.order_status = 'Delivered' THEN 1 ELSE 0 END) AS completed_orders,
           MAX(o.created_at) AS latest_order_at
         FROM customers c
         INNER JOIN orders o ON o.customer_id = c.id
         GROUP BY c.id, c.full_name, c.phone
         ORDER BY latest_order_at DESC
         LIMIT 100`
      )
      .all<CustomerDirectoryRow>();
    return res.results;
  }
}
