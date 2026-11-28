import { CategoryRepository } from '../repositories/category.repository';
import {
  ProductRepository,
  ProductRow,
  ProductVariantRow,
} from '../repositories/product.repository';
import { ReviewRepository } from '../repositories/review.repository';
import { Errors } from '../utils/errors';
import { buildPaginationMeta, PaginationParams } from '../utils/url';
import { CreateProductInput } from '../validators/product.validator';
import { AuditService } from './audit.service';

function safeParseJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function mapVariant(v: ProductVariantRow) {
  return {
    id: v.id,
    size: v.size,
    flavour: v.flavour,
    eggType: v.egg_type,
    additionalPricePaisa: v.additional_price,
    isAvailable: v.is_available === 1,
  };
}

function mapProduct(row: ProductRow, variants: ProductVariantRow[] = []) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    shortDescription: row.short_description,
    description: row.description,
    categoryId: row.category_id,
    categoryName: row.category_name ?? '',
    categorySlug: row.category_slug ?? '',
    thumbnailUrl: row.thumbnail_url,
    gallery: safeParseJsonArray(row.gallery_json),
    basePricePaisa: row.base_price,
    originalPricePaisa: row.original_price,
    isFeatured: row.is_featured === 1,
    isBestseller: row.is_bestseller === 1,
    isAvailable: row.is_available === 1,
    preparationTimeHours: row.preparation_time,
    variants: variants.map(mapVariant),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class ProductService {
  constructor(
    private readonly productRepo: ProductRepository,
    private readonly categoryRepo: CategoryRepository,
    private readonly reviewRepo: ReviewRepository,
    private readonly auditService: AuditService
  ) {}

  async listPublic(categorySlug?: string, pagination?: PaginationParams) {
    const [rows, allVariants] = await Promise.all([
      this.productRepo.listPublic(categorySlug, pagination),
      this.productRepo.listAllVariantsPublic(),
    ]);

    const byProduct = new Map<string, ProductVariantRow[]>();
    for (const v of allVariants) {
      const list = byProduct.get(v.product_id) ?? [];
      list.push(v);
      byProduct.set(v.product_id, list);
    }

    return rows.map((row) => mapProduct(row, byProduct.get(row.id) ?? []));
  }

  async listPublicPaginated(categorySlug?: string, pagination?: PaginationParams) {
    const [products, total] = await Promise.all([
      this.listPublic(categorySlug, pagination),
      pagination ? this.productRepo.countPublic(categorySlug) : Promise.resolve(-1),
    ]);
    const resolvedTotal = total >= 0 ? total : products.length;
    return {
      products,
      pagination: buildPaginationMeta(resolvedTotal, pagination),
    };
  }

  async getPublicBySlug(slug: string) {
    const product = await this.productRepo.findPublicBySlug(slug);
    if (!product) {
      throw Errors.notFound('Product not found.');
    }
    const [variants, reviews] = await Promise.all([
      this.productRepo.listVariantsForProduct(product.id, false),
      this.reviewRepo.listApprovedPublic(product.id),
    ]);

    return {
      ...mapProduct(product, variants),
      reviews: reviews.map((r) => ({
        id: r.id,
        customerName: r.customer_name,
        rating: r.rating,
        reviewText: r.review_text,
        createdAt: r.created_at,
      })),
    };
  }

  async listAdmin(pagination?: PaginationParams) {
    const rows = await this.productRepo.listAllAdmin(pagination);
    const mapped = await Promise.all(
      rows.map(async (row) => {
        const variants = await this.productRepo.listVariantsForProduct(row.id, true);
        return mapProduct(row, variants);
      })
    );
    return mapped;
  }

  async listAdminPaginated(pagination?: PaginationParams) {
    const [products, total] = await Promise.all([
      this.listAdmin(pagination),
      pagination ? this.productRepo.countAllAdmin() : Promise.resolve(-1),
    ]);
    const resolvedTotal = total >= 0 ? total : products.length;
    return {
      products,
      pagination: buildPaginationMeta(resolvedTotal, pagination),
    };
  }

  async create(input: CreateProductInput, adminId: string) {
    const category = await this.categoryRepo.findById(input.categoryId);
    if (!category) {
      throw Errors.badRequest('Referenced category does not exist.', 'INVALID_CATEGORY');
    }
    const duplicate = await this.productRepo.findBySlug(input.slug);
    if (duplicate) {
      throw Errors.conflict('A product with this slug already exists.', 'DUPLICATE_SLUG');
    }

    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const created = await this.productRepo.create(id, input, nowIso);
    if (!created) throw Errors.internal();

    const variants = await this.productRepo.listVariantsForProduct(created.id, true);

    await this.auditService.log({
      adminId,
      actionType: 'PRODUCT_CREATED',
      resourceType: 'product',
      resourceId: created.id,
      metadata: { name: created.name, slug: created.slug, variantCount: variants.length },
    });

    return mapProduct(
      {
        ...created,
        category_name: category.name,
        category_slug: category.slug,
      },
      variants
    );
  }

  async update(id: string, input: CreateProductInput, adminId: string) {
    const current = await this.productRepo.findById(id);
    if (!current) {
      throw Errors.notFound('Product not found.');
    }

    const category = await this.categoryRepo.findById(input.categoryId);
    if (!category) {
      throw Errors.badRequest('Referenced category does not exist.', 'INVALID_CATEGORY');
    }

    const duplicate = await this.productRepo.findBySlug(input.slug);
    if (duplicate && duplicate.id !== id) {
      throw Errors.conflict('Another product already uses this slug.', 'DUPLICATE_SLUG');
    }

    const updated = await this.productRepo.update(id, input, new Date().toISOString());
    if (!updated) throw Errors.internal();

    const variants = await this.productRepo.listVariantsForProduct(id, true);

    await this.auditService.log({
      adminId,
      actionType: 'PRODUCT_UPDATED',
      resourceType: 'product',
      resourceId: id,
      metadata: { name: updated.name, slug: updated.slug, variantCount: variants.length },
    });

    return mapProduct(
      {
        ...updated,
        category_name: category.name,
        category_slug: category.slug,
      },
      variants
    );
  }

  async delete(id: string, adminId: string) {
    const current = await this.productRepo.findById(id);
    if (!current) {
      throw Errors.notFound('Product not found.');
    }
    await this.productRepo.deleteById(id);
    await this.auditService.log({
      adminId,
      actionType: 'PRODUCT_DELETED',
      resourceType: 'product',
      resourceId: id,
      metadata: { name: current.name, slug: current.slug },
    });
    return { deleted: true, id };
  }
}
