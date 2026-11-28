import { Errors } from '../utils/errors';

export const ALLOWED_CLOUDINARY_FOLDERS = [
  'maison-cake/products',
  'maison-cake/categories',
  'maison-cake/banners',
  'maison-cake/custom-requests',
  'maison-cake/brand',
] as const;

export type AllowedCloudinaryFolder = (typeof ALLOWED_CLOUDINARY_FOLDERS)[number];

const ALLOWED_IMAGE_FORMATS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface SignImageUploadInput {
  folder: AllowedCloudinaryFolder;
  format?: string;
  bytes?: number;
}

export interface ConfirmImageAssetInput {
  publicId: string;
  folder: AllowedCloudinaryFolder;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  resourceType: string;
  bytes: number;
}

export interface DeleteImageAssetInput {
  assetId?: string;
  publicId?: string;
}

function assertAllowedFolder(raw: unknown): AllowedCloudinaryFolder {
  if (
    typeof raw !== 'string' ||
    !(ALLOWED_CLOUDINARY_FOLDERS as readonly string[]).includes(raw.trim())
  ) {
    throw Errors.badRequest(
      `Invalid folder. Allowed folders: ${ALLOWED_CLOUDINARY_FOLDERS.join(', ')}.`,
      'INVALID_IMAGE_FOLDER'
    );
  }
  return raw.trim() as AllowedCloudinaryFolder;
}

export function validateSignImageInput(body: unknown): SignImageUploadInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid upload signature request.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;
  const folder = assertAllowedFolder(r.folder);

  let format: string | undefined;
  if (r.format !== undefined && r.format !== null && r.format !== '') {
    const cleanFmt = String(r.format).trim().toLowerCase().replace(/^\./, '');
    if (!ALLOWED_IMAGE_FORMATS.has(cleanFmt)) {
      throw Errors.badRequest('Only jpg, jpeg, png, and webp formats are allowed.', 'INVALID_IMAGE_FORMAT');
    }
    format = cleanFmt;
  }

  let bytes: number | undefined;
  if (r.bytes !== undefined && r.bytes !== null) {
    if (typeof r.bytes !== 'number' || !Number.isFinite(r.bytes) || r.bytes <= 0) {
      throw Errors.badRequest('File size must be greater than zero.', 'VALIDATION_ERROR');
    }
    if (r.bytes > MAX_IMAGE_BYTES) {
      throw Errors.badRequest('Image file size must not exceed 5 MB.', 'FILE_TOO_LARGE');
    }
    bytes = Math.floor(r.bytes);
  }

  return { folder, format, bytes };
}

export function validateConfirmImageInput(body: unknown): ConfirmImageAssetInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid image confirmation payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;
  const folder = assertAllowedFolder(r.folder);
  const publicId = typeof r.publicId === 'string' ? r.publicId.trim() : '';
  const secureUrl = typeof r.secureUrl === 'string' ? r.secureUrl.trim() : '';
  const format = typeof r.format === 'string' ? r.format.trim().toLowerCase() : '';
  const resourceType = typeof r.resourceType === 'string' ? r.resourceType.trim().toLowerCase() : 'image';
  const width = typeof r.width === 'number' && Number.isInteger(r.width) ? r.width : 0;
  const height = typeof r.height === 'number' && Number.isInteger(r.height) ? r.height : 0;
  const bytes = typeof r.bytes === 'number' && Number.isInteger(r.bytes) ? r.bytes : 0;

  if (!publicId || !publicId.startsWith(`${folder}/`)) {
    throw Errors.badRequest('publicId must reside within the authorized folder.', 'VALIDATION_ERROR');
  }
  if (!ALLOWED_IMAGE_FORMATS.has(format)) {
    throw Errors.badRequest('Unsupported image format.', 'INVALID_IMAGE_FORMAT');
  }
  if (resourceType !== 'image') {
    throw Errors.badRequest('Only image resource_type is allowed.', 'VALIDATION_ERROR');
  }
  if (bytes <= 0 || bytes > MAX_IMAGE_BYTES) {
    throw Errors.badRequest('Image size exceeds the 5 MB limit.', 'FILE_TOO_LARGE');
  }
  if (!secureUrl.startsWith('https://res.cloudinary.com/')) {
    throw Errors.badRequest('secureUrl must be a valid Cloudinary HTTPS URL.', 'VALIDATION_ERROR');
  }

  return {
    publicId: publicId.slice(0, 200),
    folder,
    secureUrl: secureUrl.slice(0, 500),
    width: Math.max(0, width),
    height: Math.max(0, height),
    format,
    resourceType,
    bytes,
  };
}

export function validateDeleteImageInput(body: unknown): DeleteImageAssetInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid image deletion payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;
  const assetId = typeof r.assetId === 'string' ? r.assetId.trim() : undefined;
  const publicId = typeof r.publicId === 'string' ? r.publicId.trim() : undefined;

  if (!assetId && !publicId) {
    throw Errors.badRequest('assetId or publicId is required.', 'VALIDATION_ERROR');
  }

  return { assetId, publicId };
}
