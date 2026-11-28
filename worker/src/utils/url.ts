import { Errors } from './errors';

const STATIC_LOCAL_IMAGE_REGEX =
  /^\/(?:src\/assets|assets|img)\/[a-zA-Z0-9_./-]+\.(?:jpg|jpeg|png|webp)$/i;
const CLOUDINARY_GENERIC_PATH_REGEX = /^\/[a-zA-Z0-9_-]+\/image\/upload\/.+$/;
const PRIVATE_HOST_REGEX =
  /^(?:localhost|0\.0\.0\.0|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|169\.254\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\]|.*\.local|.*\.internal)$/i;

function assertNoUnsafeSchemeOrProtocolRelative(trimmed: string, field: string): void {
  const lower = trimmed.toLowerCase();
  if (
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('file:')
  ) {
    throw Errors.badRequest(`${field} uses an unsafe URL format.`, 'VALIDATION_ERROR');
  }
}

export function validateAdminMediaUrl(
  raw: unknown,
  field: string,
  cloudName?: string,
  required = false
): string {
  if (typeof raw !== 'string' || !raw.trim()) {
    if (required) {
      throw Errors.badRequest(`${field} is required.`, 'VALIDATION_ERROR');
    }
    return '';
  }

  const trimmed = raw.trim();
  assertNoUnsafeSchemeOrProtocolRelative(trimmed, field);

  if (trimmed.startsWith('/')) {
    if (trimmed.includes('..') || !STATIC_LOCAL_IMAGE_REGEX.test(trimmed)) {
      throw Errors.badRequest(
        `${field} must be a Cloudinary HTTPS URL or an authorized static asset path.`,
        'VALIDATION_ERROR'
      );
    }
    return trimmed.slice(0, 500);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw Errors.badRequest(
      `${field} must be a valid Cloudinary HTTPS URL.`,
      'VALIDATION_ERROR'
    );
  }

  if (
    parsed.protocol !== 'https:' ||
    parsed.hostname.toLowerCase() !== 'res.cloudinary.com' ||
    parsed.username ||
    parsed.password ||
    parsed.pathname.includes('..')
  ) {
    throw Errors.badRequest(
      `${field} must use the configured Cloudinary HTTPS delivery host (res.cloudinary.com).`,
      'VALIDATION_ERROR'
    );
  }

  const normalizedCloud = cloudName?.trim();
  if (normalizedCloud && !normalizedCloud.startsWith('REPLACE_WITH_')) {
    const requiredPrefix = `/${normalizedCloud}/image/upload/`;
    if (!parsed.pathname.startsWith(requiredPrefix) || parsed.pathname.length <= requiredPrefix.length) {
      throw Errors.badRequest(
        `${field} must belong to the configured Cloudinary media cloud.`,
        'VALIDATION_ERROR'
      );
    }
  } else if (!CLOUDINARY_GENERIC_PATH_REGEX.test(parsed.pathname)) {
    throw Errors.badRequest(
      `${field} must be a valid Cloudinary image upload URL.`,
      'VALIDATION_ERROR'
    );
  }

  return trimmed.slice(0, 500);
}

export function validateSafeBannerLink(raw: unknown, field: string): string {
  if (typeof raw !== 'string' || !raw.trim()) {
    return '';
  }

  const trimmed = raw.trim();
  assertNoUnsafeSchemeOrProtocolRelative(trimmed, field);

  if (trimmed.startsWith('/')) {
    if (trimmed.includes('..')) {
      throw Errors.badRequest(`${field} contains an invalid path.`, 'VALIDATION_ERROR');
    }
    return trimmed.slice(0, 500);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw Errors.badRequest(
      `${field} must be a valid route path or http/https URL.`,
      'VALIDATION_ERROR'
    );
  }

  if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || parsed.username || parsed.password) {
    throw Errors.badRequest(`${field} uses an unsafe protocol.`, 'VALIDATION_ERROR');
  }

  return trimmed.slice(0, 500);
}

export function validateSafeSocialUrl(raw: unknown, field: string): string {
  if (typeof raw !== 'string' || !raw.trim()) {
    return '';
  }

  const trimmed = raw.trim();
  assertNoUnsafeSchemeOrProtocolRelative(trimmed, field);

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw Errors.badRequest(`${field} must be a valid http/https URL.`, 'VALIDATION_ERROR');
  }

  if (
    (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
    parsed.username ||
    parsed.password ||
    PRIVATE_HOST_REGEX.test(parsed.hostname)
  ) {
    throw Errors.badRequest(`${field} must be a valid public URL.`, 'VALIDATION_ERROR');
  }

  return trimmed.slice(0, 500);
}

export function validatePublicReferenceUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) {
    return null;
  }

  const trimmed = raw.trim();
  assertNoUnsafeSchemeOrProtocolRelative(trimmed, 'Reference image URL');

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw Errors.badRequest(
      'Reference image URL must be a valid HTTPS URL.',
      'VALIDATION_ERROR'
    );
  }

  if (
    parsed.protocol !== 'https:' ||
    parsed.username ||
    parsed.password ||
    PRIVATE_HOST_REGEX.test(parsed.hostname)
  ) {
    throw Errors.badRequest(
      'Reference image URL must be a valid public HTTPS URL.',
      'VALIDATION_ERROR'
    );
  }

  return trimmed.slice(0, 500);
}

export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function parseOptionalPagination(
  url: URL,
  defaultLimit = 20
): PaginationParams | undefined {
  const rawPage = url.searchParams.get('page');
  const rawLimit = url.searchParams.get('limit');
  if (rawPage === null && rawLimit === null) {
    return undefined;
  }

  const parsedPage = Number.parseInt(rawPage ?? '1', 10);
  const parsedLimit = Number.parseInt(rawLimit ?? String(defaultLimit), 10);

  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, 1000) : 1;
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : defaultLimit;

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

export function buildPaginationMeta(
  total: number,
  pagination?: PaginationParams
): PaginationMeta {
  const safeTotal = Math.max(0, total);
  if (!pagination) {
    return {
      page: 1,
      limit: safeTotal > 0 ? safeTotal : 20,
      total: safeTotal,
      totalPages: 1,
    };
  }
  const totalPages = Math.max(1, Math.ceil(safeTotal / pagination.limit));
  return {
    page: pagination.page,
    limit: pagination.limit,
    total: safeTotal,
    totalPages,
  };
}
