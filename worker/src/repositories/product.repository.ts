import { D1Database } from '../types/env';
import { PaginationParams } from '../utils/url';
import { CreateProductInput, ProductVariantInput } from '../validators/product.validator';

export interface ProductRow {
  id: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  thumbnail_url: string;
  gallery_json: string;
  base_price: number;
  original_price: number | null;
  is_featured: number;
  is_bestseller: number;
  is_available: number;
  preparation_time: number;
  created_at: string;
  updated_at: string;
}

export interface ProductVariantRow {
  id: string;
  product_id: string;
  size: string;
  flavour: string;
  egg_type: 'With Egg' | 'Eggless';
  additional_price: number;
  is_available: number;
}

export class ProductRepository {
  constructor(private readonly db: D1Database) {}

  async listPublic(categorySlug?: string, pagination?: PaginationParams): Promise<ProductRow[]> {
    const limitClause = pagination ? ' LIMIT ?2 OFFSET ?3' : '';
    const limitClauseNoCat = pagination ? ' LIMIT ?1 OFFSET ?2' : '';

    if (categorySlug) {
      const stmt = this.db.prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p
         INNER JOIN categories c ON c.id = p.category_id
         WHERE p.is_available = 1 AND c.is_active = 1 AND c.slug = ?1
         ORDER BY p.is_featured DESC, p.created_at DESC${limitClause}`
      );
      const res = pagination
        ? await stmt.bind(categorySlug, pagination.limit, pagination.offset).all<ProductRow>()
        : await stmt.bind(categorySlug).all<ProductRow>();
      return res.results;
    }

    const stmt = this.db.prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       INNER JOIN categories c ON c.id = p.category_id
       WHERE p.is_available = 1 AND c.is_active = 1
       ORDER BY p.is_featured DESC, p.created_at DESC${limitClauseNoCat}`
    );
    const res = pagination
      ? await stmt.bind(pagination.limit, pagination.offset).all<ProductRow>()
      : await stmt.all<ProductRow>();
    return res.results;
  }

  async countPublic(categorySlug?: string): Promise<number> {
    if (categorySlug) {
      const row = await this.db
        .prepare(
          `SELECT COUNT(*) AS total
           FROM products p
           INNER JOIN categories c ON c.id = p.category_id
           WHERE p.is_available = 1 AND c.is_active = 1 AND c.slug = ?1`
        )
        .bind(categorySlug)
        .first<{ total: number }>();
      return Number(row?.total ?? 0);
    }
    const row = await this.db
      .prepare(
        `SELECT COUNT(*) AS total
         FROM products p
         INNER JOIN categories c ON c.id = p.category_id
         WHERE p.is_available = 1 AND c.is_active = 1`
      )
      .first<{ total: number }>();
    return Number(row?.total ?? 0);
  }

  async findPublicBySlug(slug: string): Promise<ProductRow | null> {
    return this.db
      .prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p
         INNER JOIN categories c ON c.id = p.category_id
         WHERE p.slug = ?1 AND p.is_available = 1 AND c.is_active = 1
         LIMIT 1`
      )
      .bind(slug)
      .first<ProductRow>();
  }

  async listVariantsForProduct(productId: string, includeUnavailable = false): Promise<ProductVariantRow[]> {
    const sql = includeUnavailable
      ? `SELECT id, product_id, size, flavour, egg_type, additional_price, is_available
         FROM product_variants
         WHERE product_id = ?1
         ORDER BY additional_price ASC`
      : `SELECT id, product_id, size, flavour, egg_type, additional_price, is_available
         FROM product_variants
         WHERE product_id = ?1 AND is_available = 1
         ORDER BY additional_price ASC`;
    const res = await this.db.prepare(sql).bind(productId).all<ProductVariantRow>();
    return res.results;
  }

  async listAllVariantsPublic(): Promise<ProductVariantRow[]> {
    const res = await this.db
      .prepare(
        `SELECT id, product_id, size, flavour, egg_type, additional_price, is_available
         FROM product_variants
         WHERE is_available = 1
         ORDER BY additional_price ASC`
      )
      .all<ProductVariantRow>();
    return res.results;
  }

  async findVariantById(variantId: string): Promise<ProductVariantRow | null> {
    return this.db
      .prepare(
        `SELECT id, product_id, size, flavour, egg_type, additional_price, is_available
         FROM product_variants
         WHERE id = ?1
         LIMIT 1`
      )
      .bind(variantId)
      .first<ProductVariantRow>();
  }

  async listAllAdmin(pagination?: PaginationParams): Promise<ProductRow[]> {
    const stmt = this.db.prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.created_at DESC${pagination ? ' LIMIT ?1 OFFSET ?2' : ''}`
    );
    const res = pagination
      ? await stmt.bind(pagination.limit, pagination.offset).all<ProductRow>()
      : await stmt.all<ProductRow>();
    return res.results;
  }

  async countAllAdmin(): Promise<number> {
    const row = await this.db
      .prepare('SELECT COUNT(*) AS total FROM products')
      .first<{ total: number }>();
    return Number(row?.total ?? 0);
  }

  async countStats(): Promise<{ totalProducts: number; activeProducts: number }> {
    const row = await this.db
      .prepare(
        `SELECT
           COUNT(*) AS total_products,
           SUM(CASE WHEN is_available = 1 THEN 1 ELSE 0 END) AS active_products
         FROM products`
      )
      .first<{ total_products: number; active_products: number | null }>();
    return {
      totalProducts: Number(row?.total_products ?? 0),
      activeProducts: Number(row?.active_products ?? 0),
    };
  }

  async findById(id: string): Promise<ProductRow | null> {
    return this.db
      .prepare(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.id = ?1
         LIMIT 1`
      )
      .bind(id)
      .first<ProductRow>();
  }

  async findBySlug(slug: string): Promise<ProductRow | null> {
    return this.db
      .prepare('SELECT * FROM products WHERE slug = ?1 LIMIT 1')
      .bind(slug)
      .first<ProductRow>();
  }

  async create(id: string, input: CreateProductInput, nowIso: string): Promise<ProductRow | null> {
    const statements = [
      this.db
        .prepare(
          `INSERT INTO products (
             id, name, slug, short_description, description, category_id,
             thumbnail_url, gallery_json, base_price, original_price,
             is_featured, is_bestseller, is_available, preparation_time,
             created_at, updated_at
           ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?15)`
        )
        .bind(
          id,
          input.name,
          input.slug,
          input.shortDescription,
          input.description,
          input.categoryId,
          input.thumbnailUrl,
          JSON.stringify(input.gallery),
          input.basePricePaisa,
          input.originalPricePaisa,
          input.isFeatured ? 1 : 0,
          input.isBestseller ? 1 : 0,
          input.isAvailable ? 1 : 0,
          input.preparationTime,
          nowIso
        ),
    ];

    for (const v of input.variants) {
      statements.push(this.buildInsertVariantStmt(id, v, nowIso));
    }

    await this.db.batch(statements);
    return this.findById(id);
  }

  async update(id: string, input: CreateProductInput, nowIso: string): Promise<ProductRow | null> {
    const statements = [
      this.db
        .prepare(
          `UPDATE products
           SET name = ?1, slug = ?2, short_description = ?3, description = ?4, category_id = ?5,
               thumbnail_url = ?6, gallery_json = ?7, base_price = ?8, original_price = ?9,
               is_featured = ?10, is_bestseller = ?11, is_available = ?12, preparation_time = ?13,
               updated_at = ?14
           WHERE id = ?15`
        )
        .bind(
          input.name,
          input.slug,
          input.shortDescription,
          input.description,
          input.categoryId,
          input.thumbnailUrl,
          JSON.stringify(input.gallery),
          input.basePricePaisa,
          input.originalPricePaisa,
          input.isFeatured ? 1 : 0,
          input.isBestseller ? 1 : 0,
          input.isAvailable ? 1 : 0,
          input.preparationTime,
          nowIso,
          id
        ),
      this.db.prepare('DELETE FROM product_variants WHERE product_id = ?1').bind(id),
    ];

    for (const v of input.variants) {
      statements.push(this.buildInsertVariantStmt(id, v, nowIso));
    }

    await this.db.batch(statements);
    return this.findById(id);
  }

  private buildInsertVariantStmt(productId: string, v: ProductVariantInput, nowIso: string) {
    return this.db
      .prepare(
        `INSERT INTO product_variants (
           id, product_id, size, flavour, egg_type, additional_price, is_available, created_at, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8)`
      )
      .bind(
        v.id || crypto.randomUUID(),
        productId,
        v.size,
        v.flavour,
        v.eggType,
        v.additionalPricePaisa,
        v.isAvailable ? 1 : 0,
        nowIso
      );
  }

  async deleteById(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM products WHERE id = ?1').bind(id).run();
  }
}
