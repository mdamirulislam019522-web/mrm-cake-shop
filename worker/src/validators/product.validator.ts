import { Errors } from '../utils/errors';
import { validateAdminMediaUrl } from '../utils/url';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ALLOWED_SIZES = new Set(['0.5 lb', '1 lb', '2 lb', '3 lb']);
const ALLOWED_EGG_TYPES = new Set(['With Egg', 'Eggless']);

export interface ProductVariantInput {
  id?: string;
  size: '0.5 lb' | '1 lb' | '2 lb' | '3 lb';
  flavour: string;
  eggType: 'With Egg' | 'Eggless';
  additionalPricePaisa: number;
  isAvailable: boolean;
}

export interface CreateProductInput {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  thumbnailUrl: string;
  gallery: string[];
  basePricePaisa: number;
  originalPricePaisa: number | null;
  isFeatured: boolean;
  isBestseller: boolean;
  isAvailable: boolean;
  preparationTime: number;
  variants: ProductVariantInput[];
}

export function validateCreateProduct(
  body: unknown,
  options?: { cloudName?: string }
): CreateProductInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid product payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;

  const name = typeof r.name === 'string' ? r.name.trim() : '';
  const slug = typeof r.slug === 'string' ? r.slug.trim().toLowerCase() : '';
  const categoryId = typeof r.categoryId === 'string' ? r.categoryId.trim() : '';

  if (name.length < 2 || name.length > 120) {
    throw Errors.badRequest('Product name must be 2 to 120 characters.', 'VALIDATION_ERROR');
  }
  if (!SLUG_REGEX.test(slug) || slug.length > 140) {
    throw Errors.badRequest('Invalid product slug.', 'VALIDATION_ERROR');
  }
  if (!categoryId || categoryId.length > 64) {
    throw Errors.badRequest('Valid categoryId is required.', 'VALIDATION_ERROR');
  }

  const basePricePaisa = r.basePricePaisa;
  if (
    typeof basePricePaisa !== 'number' ||
    !Number.isInteger(basePricePaisa) ||
    basePricePaisa < 0 ||
    basePricePaisa > 100_000_000
  ) {
    throw Errors.badRequest('basePricePaisa must be a non-negative integer.', 'VALIDATION_ERROR');
  }

  let originalPricePaisa: number | null = null;
  if (r.originalPricePaisa !== undefined && r.originalPricePaisa !== null) {
    if (
      typeof r.originalPricePaisa !== 'number' ||
      !Number.isInteger(r.originalPricePaisa) ||
      r.originalPricePaisa < basePricePaisa ||
      r.originalPricePaisa > 100_000_000
    ) {
      throw Errors.badRequest(
        'originalPricePaisa must be an integer greater than or equal to basePricePaisa.',
        'VALIDATION_ERROR'
      );
    }
    originalPricePaisa = r.originalPricePaisa;
  }

  const gallery = Array.isArray(r.gallery)
    ? r.gallery
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, 8)
        .map((url, idx) =>
          validateAdminMediaUrl(url, `gallery[${idx}]`, options?.cloudName, false)
        )
    : [];

  const thumbnailUrl = validateAdminMediaUrl(
    r.thumbnailUrl,
    'thumbnailUrl',
    options?.cloudName,
    false
  );

  const preparationTime =
    typeof r.preparationTime === 'number' && Number.isInteger(r.preparationTime)
      ? Math.max(1, Math.min(r.preparationTime, 240))
      : 12;

  const rawVariants = Array.isArray(r.variants) ? r.variants : [];
  if (rawVariants.length > 48) {
    throw Errors.badRequest('Maximum 48 variants allowed per product.', 'VALIDATION_ERROR');
  }

  const variants: ProductVariantInput[] = rawVariants.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw Errors.badRequest(`Variant at index ${idx} is invalid.`, 'VALIDATION_ERROR');
    }
    const v = item as Record<string, unknown>;
    const size = typeof v.size === 'string' ? v.size.trim() : '';
    const flavour = typeof v.flavour === 'string' ? v.flavour.trim() : '';
    const eggType = typeof v.eggType === 'string' ? v.eggType.trim() : '';
    const additionalPricePaisa =
      typeof v.additionalPricePaisa === 'number' ? v.additionalPricePaisa : 0;

    if (!ALLOWED_SIZES.has(size)) {
      throw Errors.badRequest(
        `Variant ${idx + 1}: size must be one of 0.5 lb, 1 lb, 2 lb, 3 lb.`,
        'VALIDATION_ERROR'
      );
    }
    if (flavour.length < 2 || flavour.length > 60) {
      throw Errors.badRequest(
        `Variant ${idx + 1}: flavour must be 2 to 60 characters.`,
        'VALIDATION_ERROR'
      );
    }
    if (!ALLOWED_EGG_TYPES.has(eggType)) {
      throw Errors.badRequest(
        `Variant ${idx + 1}: eggType must be With Egg or Eggless.`,
        'VALIDATION_ERROR'
      );
    }
    if (
      !Number.isInteger(additionalPricePaisa) ||
      additionalPricePaisa < 0 ||
      additionalPricePaisa > 50_000_000
    ) {
      throw Errors.badRequest(
        `Variant ${idx + 1}: additionalPricePaisa must be a non-negative integer.`,
        'VALIDATION_ERROR'
      );
    }

    return {
      id: typeof v.id === 'string' && v.id.trim().length > 0 ? v.id.trim().slice(0, 64) : undefined,
      size: size as ProductVariantInput['size'],
      flavour,
      eggType: eggType as ProductVariantInput['eggType'],
      additionalPricePaisa,
      isAvailable: typeof v.isAvailable === 'boolean' ? v.isAvailable : true,
    };
  });

  return {
    name,
    slug,
    shortDescription:
      typeof r.shortDescription === 'string' ? r.shortDescription.trim().slice(0, 300) : '',
    description: typeof r.description === 'string' ? r.description.trim().slice(0, 2500) : '',
    categoryId,
    thumbnailUrl,
    gallery,
    basePricePaisa,
    originalPricePaisa,
    isFeatured: typeof r.isFeatured === 'boolean' ? r.isFeatured : false,
    isBestseller: typeof r.isBestseller === 'boolean' ? r.isBestseller : false,
    isAvailable: typeof r.isAvailable === 'boolean' ? r.isAvailable : true,
    preparationTime,
    variants,
  };
}
