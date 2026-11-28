import { BannerRepository, BannerRow } from '../repositories/banner.repository';
import { Errors } from '../utils/errors';
import { BannerInput } from '../validators/banner.validator';
import { AuditService } from './audit.service';

function mapBanner(row: BannerRow) {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    imageUrl: row.image_url,
    buttonText: row.button_text,
    buttonLink: row.button_link,
    isActive: row.is_active === 1,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class BannerService {
  constructor(
    private readonly bannerRepo: BannerRepository,
    private readonly auditService: AuditService
  ) {}

  async listPublicBanners() {
    const rows = await this.bannerRepo.listActivePublic();
    return rows.map(mapBanner);
  }

  async listAdmin() {
    const rows = await this.bannerRepo.listAllAdmin();
    return rows.map(mapBanner);
  }

  async create(input: BannerInput, adminId: string) {
    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const created = await this.bannerRepo.create(id, input, nowIso);
    if (!created) throw Errors.internal();

    await this.auditService.log({
      adminId,
      actionType: 'BANNER_CREATED',
      resourceType: 'banner',
      resourceId: created.id,
      metadata: { title: created.title },
    });

    return mapBanner(created);
  }

  async update(id: string, input: BannerInput, adminId: string) {
    const current = await this.bannerRepo.findById(id);
    if (!current) {
      throw Errors.notFound('Banner not found.');
    }

    const updated = await this.bannerRepo.update(id, input, new Date().toISOString());
    if (!updated) throw Errors.internal();

    await this.auditService.log({
      adminId,
      actionType: 'BANNER_UPDATED',
      resourceType: 'banner',
      resourceId: id,
      metadata: { title: updated.title, isActive: input.isActive },
    });

    return mapBanner(updated);
  }

  async delete(id: string, adminId: string) {
    const current = await this.bannerRepo.findById(id);
    if (!current) {
      throw Errors.notFound('Banner not found.');
    }

    await this.bannerRepo.deleteById(id);
    await this.auditService.log({
      adminId,
      actionType: 'BANNER_DELETED',
      resourceType: 'banner',
      resourceId: id,
      metadata: { title: current.title },
    });

    return { deleted: true, id };
  }
}
