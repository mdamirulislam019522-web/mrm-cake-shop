import { Errors } from '../utils/errors';
import { validateAdminMediaUrl } from '../utils/url';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface CreateCategoryInput {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
}

export function validateCreateCategory(
  body: unknown,
  options?: { cloudName?: string }
): CreateCategoryInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid category payload.', 'VALIDATION_ERROR');
  }
  const record = body as Record<string, unknown>;
  const name = typeof record.name === 'string' ? record.name.trim() : '';
  const slug = typeof record.slug === 'string' ? record.slug.trim().toLowerCase() : '';

  if (name.length < 2 || name.length > 80) {
    throw Errors.badRequest('Category name must be 2 to 80 characters.', 'VALIDATION_ERROR');
  }
  if (!SLUG_REGEX.test(slug) || slug.length > 100) {
    throw Errors.badRequest(
      'Category slug must contain lowercase letters, numbers, and hyphens.',
      'VALIDATION_ERROR'
    );
  }

  const description =
    typeof record.description === 'string' ? record.description.trim().slice(0, 500) : '';
  const imageUrl = validateAdminMediaUrl(
    record.imageUrl,
    'imageUrl',
    options?.cloudName,
    false
  );
  const isActive = typeof record.isActive === 'boolean' ? record.isActive : true;
  const sortOrder =
    typeof record.sortOrder === 'number' && Number.isInteger(record.sortOrder)
      ? Math.max(0, Math.min(record.sortOrder, 9999))
      : 0;

  return { name, slug, description, imageUrl, isActive, sortOrder };
}
