import { CategoryRepository, CategoryRow } from '../repositories/category.repository';
import { Errors } from '../utils/errors';
import { CreateCategoryInput } from '../validators/category.validator';
import { AuditService } from './audit.service';

function mapAdminCategory(row: CategoryRow) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    imageUrl: row.image_url,
    isActive: row.is_active === 1,
    sortOrder: row.sort_order,
    productCount: Number(row.product_count ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class CategoryService {
  constructor(
    private readonly categoryRepo: CategoryRepository,
    private readonly auditService: AuditService
  ) {}

  async listPublic() {
    const rows = await this.categoryRepo.listPublic();
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      imageUrl: row.image_url,
      sortOrder: row.sort_order,
    }));
  }

  async listAdmin() {
    const rows = await this.categoryRepo.listAll();
    return rows.map(mapAdminCategory);
  }

  async create(input: CreateCategoryInput, adminId: string) {
    const existing = await this.categoryRepo.findBySlug(input.slug);
    if (existing) {
      throw Errors.conflict('A category with this slug already exists.', 'DUPLICATE_SLUG');
    }
    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const created = await this.categoryRepo.create(id, input, nowIso);
    if (!created) throw Errors.internal();

    await this.auditService.log({
      adminId,
      actionType: 'CATEGORY_CREATED',
      resourceType: 'category',
      resourceId: created.id,
      metadata: { name: created.name, slug: created.slug },
    });

    return mapAdminCategory(created);
  }

  async update(id: string, input: CreateCategoryInput, adminId: string) {
    const current = await this.categoryRepo.findById(id);
    if (!current) {
      throw Errors.notFound('Category not found.');
    }

    const duplicate = await this.categoryRepo.findBySlug(input.slug);
    if (duplicate && duplicate.id !== id) {
      throw Errors.conflict('Another category already uses this slug.', 'DUPLICATE_SLUG');
    }

    const updated = await this.categoryRepo.update(id, input, new Date().toISOString());
    if (!updated) throw Errors.internal();

    await this.auditService.log({
      adminId,
      actionType: 'CATEGORY_UPDATED',
      resourceType: 'category',
      resourceId: updated.id,
      metadata: { name: updated.name, slug: updated.slug },
    });

    return mapAdminCategory(updated);
  }

  async delete(id: string, adminId: string) {
    const current = await this.categoryRepo.findById(id);
    if (!current) {
      throw Errors.notFound('Category not found.');
    }

    const productCount = await this.categoryRepo.countReferencingProducts(id);
    if (productCount > 0) {
      throw Errors.conflict(
        `Cannot delete category "${current.name}" while ${productCount} product(s) still reference it.`,
        'CATEGORY_IN_USE'
      );
    }

    await this.categoryRepo.deleteById(id);
    await this.auditService.log({
      adminId,
      actionType: 'CATEGORY_DELETED',
      resourceType: 'category',
      resourceId: id,
      metadata: { name: current.name },
    });

    return { deleted: true, id };
  }
}
