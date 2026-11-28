import { D1Database } from '../types/env';
import { BannerInput } from '../validators/banner.validator';

export interface BannerRow {
  id: string;
  title: string;
  subtitle: string;
  image_url: string;
  button_text: string;
  button_link: string;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export class BannerRepository {
  constructor(private readonly db: D1Database) {}

  async listActivePublic(): Promise<BannerRow[]> {
    const res = await this.db
      .prepare(
        `SELECT id, title, subtitle, image_url, button_text, button_link, is_active, sort_order, created_at, updated_at
         FROM banners
         WHERE is_active = 1
         ORDER BY sort_order ASC`
      )
      .all<BannerRow>();
    return res.results;
  }

  async listAllAdmin(): Promise<BannerRow[]> {
    const res = await this.db
      .prepare('SELECT * FROM banners ORDER BY sort_order ASC, created_at DESC')
      .all<BannerRow>();
    return res.results;
  }

  async findById(id: string): Promise<BannerRow | null> {
    return this.db
      .prepare('SELECT * FROM banners WHERE id = ?1 LIMIT 1')
      .bind(id)
      .first<BannerRow>();
  }

  async create(id: string, input: BannerInput, nowIso: string): Promise<BannerRow | null> {
    await this.db
      .prepare(
        `INSERT INTO banners (
           id, title, subtitle, image_url, button_text, button_link, is_active, sort_order, created_at, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)`
      )
      .bind(
        id,
        input.title,
        input.subtitle,
        input.imageUrl,
        input.buttonText,
        input.buttonLink,
        input.isActive ? 1 : 0,
        input.sortOrder,
        nowIso
      )
      .run();
    return this.findById(id);
  }

  async update(id: string, input: BannerInput, nowIso: string): Promise<BannerRow | null> {
    await this.db
      .prepare(
        `UPDATE banners
         SET title = ?1, subtitle = ?2, image_url = ?3, button_text = ?4, button_link = ?5,
             is_active = ?6, sort_order = ?7, updated_at = ?8
         WHERE id = ?9`
      )
      .bind(
        input.title,
        input.subtitle,
        input.imageUrl,
        input.buttonText,
        input.buttonLink,
        input.isActive ? 1 : 0,
        input.sortOrder,
        nowIso,
        id
      )
      .run();
    return this.findById(id);
  }

  async deleteById(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM banners WHERE id = ?1').bind(id).run();
  }
}
