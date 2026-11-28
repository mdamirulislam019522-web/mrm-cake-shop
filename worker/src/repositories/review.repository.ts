import { D1Database } from '../types/env';

export interface ReviewRow {
  id: string;
  customer_name: string;
  product_id: string;
  product_name?: string;
  rating: number;
  review_text: string;
  is_approved: number;
  created_at: string;
  updated_at: string;
}

export class ReviewRepository {
  constructor(private readonly db: D1Database) {}

  async listApprovedPublic(productId?: string): Promise<ReviewRow[]> {
    if (productId) {
      const res = await this.db
        .prepare(
          `SELECT r.*, p.name AS product_name
           FROM reviews r
           INNER JOIN products p ON p.id = r.product_id
           WHERE r.is_approved = 1 AND r.product_id = ?1
           ORDER BY r.created_at DESC`
        )
        .bind(productId)
        .all<ReviewRow>();
      return res.results;
    }

    const res = await this.db
      .prepare(
        `SELECT r.*, p.name AS product_name
         FROM reviews r
         INNER JOIN products p ON p.id = r.product_id
         WHERE r.is_approved = 1
         ORDER BY r.created_at DESC
         LIMIT 20`
      )
      .all<ReviewRow>();
    return res.results;
  }

  async listAllAdmin(): Promise<ReviewRow[]> {
    const res = await this.db
      .prepare(
        `SELECT r.*, p.name AS product_name
         FROM reviews r
         LEFT JOIN products p ON p.id = r.product_id
         ORDER BY r.created_at DESC`
      )
      .all<ReviewRow>();
    return res.results;
  }

  async findById(id: string): Promise<ReviewRow | null> {
    return this.db
      .prepare('SELECT * FROM reviews WHERE id = ?1 LIMIT 1')
      .bind(id)
      .first<ReviewRow>();
  }

  async createPublic(params: {
    id: string;
    customerName: string;
    productId: string;
    rating: number;
    reviewText: string;
    nowIso: string;
  }): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO reviews (id, customer_name, product_id, rating, review_text, is_approved, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6, ?6)`
      )
      .bind(
        params.id,
        params.customerName,
        params.productId,
        params.rating,
        params.reviewText,
        params.nowIso
      )
      .run();
  }

  async setApproved(id: string, isApproved: boolean, nowIso: string): Promise<ReviewRow | null> {
    await this.db
      .prepare('UPDATE reviews SET is_approved = ?1, updated_at = ?2 WHERE id = ?3')
      .bind(isApproved ? 1 : 0, nowIso, id)
      .run();
    return this.findById(id);
  }
}
