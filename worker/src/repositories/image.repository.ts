import { D1Database } from '../types/env';

export interface ImageAssetRow {
  id: string;
  public_id: string;
  folder: string;
  secure_url: string;
  width: number;
  height: number;
  format: string;
  resource_type: string;
  bytes: number;
  uploaded_by_admin_id: string | null;
  created_at: string;
}

export class ImageRepository {
  constructor(private readonly db: D1Database) {}

  async listByFolder(folder?: string): Promise<ImageAssetRow[]> {
    if (folder) {
      const res = await this.db
        .prepare(
          `SELECT * FROM image_assets
           WHERE folder = ?1
           ORDER BY created_at DESC
           LIMIT 100`
        )
        .bind(folder)
        .all<ImageAssetRow>();
      return res.results;
    }

    const res = await this.db
      .prepare('SELECT * FROM image_assets ORDER BY created_at DESC LIMIT 100')
      .all<ImageAssetRow>();
    return res.results;
  }

  async findById(id: string): Promise<ImageAssetRow | null> {
    return this.db
      .prepare('SELECT * FROM image_assets WHERE id = ?1 LIMIT 1')
      .bind(id)
      .first<ImageAssetRow>();
  }

  async findByPublicId(publicId: string): Promise<ImageAssetRow | null> {
    return this.db
      .prepare('SELECT * FROM image_assets WHERE public_id = ?1 LIMIT 1')
      .bind(publicId)
      .first<ImageAssetRow>();
  }

  async create(params: {
    id: string;
    publicId: string;
    folder: string;
    secureUrl: string;
    width: number;
    height: number;
    format: string;
    resourceType: string;
    bytes: number;
    adminId: string;
  }): Promise<ImageAssetRow | null> {
    await this.db
      .prepare(
        `INSERT INTO image_assets (
           id, public_id, folder, secure_url, width, height, format, resource_type, bytes, uploaded_by_admin_id
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`
      )
      .bind(
        params.id,
        params.publicId,
        params.folder,
        params.secureUrl,
        params.width,
        params.height,
        params.format,
        params.resourceType,
        params.bytes,
        params.adminId
      )
      .run();
    return this.findById(params.id);
  }

  async isAssetReferenced(secureUrl: string): Promise<{ inUse: boolean; reason?: string }> {
    const escapedUrl = secureUrl.replace(/[\\%_]/g, (ch) => `\\${ch}`);
    const productHit = await this.db
      .prepare(
        `SELECT id, name FROM products
         WHERE thumbnail_url = ?1 OR gallery_json LIKE ?2 ESCAPE '\\'
         LIMIT 1`
      )
      .bind(secureUrl, `%${escapedUrl}%`)
      .first<{ id: string; name: string }>();

    if (productHit) {
      return { inUse: true, reason: `Image is currently used by product "${productHit.name}".` };
    }

    const categoryHit = await this.db
      .prepare('SELECT id, name FROM categories WHERE image_url = ?1 LIMIT 1')
      .bind(secureUrl)
      .first<{ id: string; name: string }>();
    if (categoryHit) {
      return { inUse: true, reason: `Image is currently used by category "${categoryHit.name}".` };
    }

    const bannerHit = await this.db
      .prepare('SELECT id, title FROM banners WHERE image_url = ?1 LIMIT 1')
      .bind(secureUrl)
      .first<{ id: string; title: string }>();
    if (bannerHit) {
      return { inUse: true, reason: `Image is currently used by banner "${bannerHit.title}".` };
    }

    const settingsHit = await this.db
      .prepare("SELECT id FROM shop_settings WHERE id = 'default' AND logo_url = ?1 LIMIT 1")
      .bind(secureUrl)
      .first<{ id: string }>();
    if (settingsHit) {
      return { inUse: true, reason: 'Image is currently used as the shop logo.' };
    }

    return { inUse: false };
  }

  async deleteById(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM image_assets WHERE id = ?1').bind(id).run();
  }
}
