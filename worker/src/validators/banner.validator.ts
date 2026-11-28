import { Errors } from '../utils/errors';
import { validateAdminMediaUrl, validateSafeBannerLink } from '../utils/url';

export interface BannerInput {
  title: string;
  subtitle: string;
  imageUrl: string;
  buttonText: string;
  buttonLink: string;
  isActive: boolean;
  sortOrder: number;
}

export function validateBannerInput(
  body: unknown,
  options?: { cloudName?: string }
): BannerInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid banner payload.', 'VALIDATION_ERROR');
  }

  const r = body as Record<string, unknown>;
  const title = typeof r.title === 'string' ? r.title.trim() : '';
  const subtitle = typeof r.subtitle === 'string' ? r.subtitle.trim().slice(0, 240) : '';
  const buttonText = typeof r.buttonText === 'string' ? r.buttonText.trim().slice(0, 60) : '';

  if (title.length < 2 || title.length > 120) {
    throw Errors.badRequest('Banner title must be 2 to 120 characters.', 'VALIDATION_ERROR');
  }

  const imageUrl = validateAdminMediaUrl(r.imageUrl, 'imageUrl', options?.cloudName, true);
  const buttonLink = validateSafeBannerLink(r.buttonLink, 'buttonLink') || '/cakes';
  const isActive = typeof r.isActive === 'boolean' ? r.isActive : true;
  const sortOrder =
    typeof r.sortOrder === 'number' && Number.isInteger(r.sortOrder)
      ? Math.max(0, Math.min(r.sortOrder, 9999))
      : 0;

  return {
    title,
    subtitle,
    imageUrl,
    buttonText: buttonText || 'Explore Collection',
    buttonLink,
    isActive,
    sortOrder,
  };
}
