import { D1Database } from '../types/env';

export interface CouponRow {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  minimum_order: number;
  is_active: number;
  starts_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export class CouponRepository {
  constructor(private readonly db: D1Database) {}

  async listAll(): Promise<CouponRow[]> {
    const res = await this.db
      .prepare('SELECT * FROM coupons ORDER BY created_at DESC')
      .all<CouponRow>();
    return res.results;
  }

  async findById(id: string): Promise<CouponRow | null> {
    return this.db
      .prepare('SELECT * FROM coupons WHERE id = ?1 LIMIT 1')
      .bind(id)
      .first<CouponRow>();
  }

  async findByCode(code: string): Promise<CouponRow | null> {
    return this.db
      .prepare('SELECT * FROM coupons WHERE UPPER(code) = UPPER(?1) LIMIT 1')
      .bind(code.trim())
      .first<CouponRow>();
  }

  async create(params: {
    id: string;
    code: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    minimumOrder: number;
    isActive: boolean;
    startsAt: string | null;
    expiresAt: string | null;
    nowIso: string;
  }): Promise<CouponRow | null> {
    await this.db
      .prepare(
        `INSERT INTO coupons (
           id, code, discount_type, discount_value, minimum_order, is_active, starts_at, expires_at, created_at, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)`
      )
      .bind(
        params.id,
        params.code.toUpperCase(),
        params.discountType,
        params.discountValue,
        params.minimumOrder,
        params.isActive ? 1 : 0,
        params.startsAt,
        params.expiresAt,
        params.nowIso
      )
      .run();
    return this.findById(params.id);
  }

  async update(
    id: string,
    params: {
      code: string;
      discountType: 'percentage' | 'fixed';
      discountValue: number;
      minimumOrder: number;
      isActive: boolean;
      startsAt: string | null;
      expiresAt: string | null;
      nowIso: string;
    }
  ): Promise<CouponRow | null> {
    await this.db
      .prepare(
        `UPDATE coupons
         SET code = ?1, discount_type = ?2, discount_value = ?3, minimum_order = ?4,
             is_active = ?5, starts_at = ?6, expires_at = ?7, updated_at = ?8
         WHERE id = ?9`
      )
      .bind(
        params.code.toUpperCase(),
        params.discountType,
        params.discountValue,
        params.minimumOrder,
        params.isActive ? 1 : 0,
        params.startsAt,
        params.expiresAt,
        params.nowIso,
        id
      )
      .run();
    return this.findById(id);
  }

  async deleteById(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM coupons WHERE id = ?1').bind(id).run();
  }
}
