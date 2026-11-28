import { D1Database } from '../types/env';
import { CreateCategoryInput } from '../validators/category.validator';

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
  product_count?: number;
}

export class CategoryRepository {
  constructor(private readonly db: D1Database) {}

  async listPublic(): Promise<CategoryRow[]> {
    const res = await this.db
      .prepare(
        `SELECT id, name, slug, description, image_url, is_active, sort_order, created_at, updated_at
         FROM categories
         WHERE is_active = 1
         ORDER BY sort_order ASC, name ASC`
      )
      .all<CategoryRow>();
    return res.results;
  }

  async listAll(): Promise<CategoryRow[]> {
    const res = await this.db
      .prepare(
        `SELECT c.*, COUNT(p.id) AS product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.created_at DESC`
      )
      .all<CategoryRow>();
    return res.results;
  }

  async findById(id: string): Promise<CategoryRow | null> {
    return this.db
      .prepare('SELECT * FROM categories WHERE id = ?1 LIMIT 1')
      .bind(id)
      .first<CategoryRow>();
  }

  async findBySlug(slug: string): Promise<CategoryRow | null> {
    return this.db
      .prepare('SELECT * FROM categories WHERE slug = ?1 LIMIT 1')
      .bind(slug)
      .first<CategoryRow>();
  }

  async countReferencingProducts(categoryId: string): Promise<number> {
    const row = await this.db
      .prepare('SELECT COUNT(*) AS total FROM products WHERE category_id = ?1')
      .bind(categoryId)
      .first<{ total: number }>();
    return Number(row?.total ?? 0);
  }

  async create(id: string, input: CreateCategoryInput, nowIso: string): Promise<CategoryRow | null> {
    await this.db
      .prepare(
        `INSERT INTO categories (id, name, slug, description, image_url, is_active, sort_order, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8)`
      )
      .bind(
        id,
        input.name,
        input.slug,
        input.description,
        input.imageUrl,
        input.isActive ? 1 : 0,
        input.sortOrder,
        nowIso
      )
      .run();
    return this.findById(id);
  }

  async update(id: string, input: CreateCategoryInput, nowIso: string): Promise<CategoryRow | null> {
    await this.db
      .prepare(
        `UPDATE categories
         SET name = ?1, slug = ?2, description = ?3, image_url = ?4, is_active = ?5, sort_order = ?6, updated_at = ?7
         WHERE id = ?8`
      )
      .bind(
        input.name,
        input.slug,
        input.description,
        input.imageUrl,
        input.isActive ? 1 : 0,
        input.sortOrder,
        nowIso,
        id
      )
      .run();
    return this.findById(id);
  }

  async deleteById(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM categories WHERE id = ?1').bind(id).run();
  }
}
