import { ImageRepository } from '../repositories/image.repository';
import { Env } from '../types/env';
import { Errors } from '../utils/errors';
import {
  ConfirmImageAssetInput,
  DeleteImageAssetInput,
  SignImageUploadInput,
} from '../validators/image.validator';
import { AuditService } from './audit.service';

async function sha1Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-1', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string
): Promise<string> {
  const sorted = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return sha1Hex(`${sorted}${apiSecret}`);
}

function getCloudinaryConfig(env: Env): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} {
  const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim() ?? '';
  const apiKey = env.CLOUDINARY_API_KEY?.trim() ?? '';
  const apiSecret = env.CLOUDINARY_API_SECRET?.trim() ?? '';

  if (
    !cloudName ||
    !apiKey ||
    !apiSecret ||
    cloudName.startsWith('REPLACE_WITH_') ||
    apiKey.startsWith('REPLACE_WITH_') ||
    apiSecret.startsWith('REPLACE_WITH_')
  ) {
    throw Errors.misconfigured(
      'Cloudinary credentials are not yet configured on the Worker.'
    );
  }

  return { cloudName, apiKey, apiSecret };
}

export class CloudinaryService {
  constructor(
    private readonly imageRepo: ImageRepository,
    private readonly auditService: AuditService,
    private readonly env: Env
  ) {}

  async listAssets(folder?: string) {
    const rows = await this.imageRepo.listByFolder(folder);
    return rows.map((row) => ({
      id: row.id,
      publicId: row.public_id,
      folder: row.folder,
      secureUrl: row.secure_url,
      width: row.width,
      height: row.height,
      format: row.format,
      resourceType: row.resource_type,
      bytes: row.bytes,
      createdAt: row.created_at,
    }));
  }

  async generateUploadSignature(input: SignImageUploadInput) {
    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig(this.env);
    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = crypto.randomUUID();
    const allowedFormats = 'jpg,jpeg,png,webp';

    const paramsToSign = {
      allowed_formats: allowedFormats,
      folder: input.folder,
      public_id: publicId,
      timestamp,
    };

    const signature = await signCloudinaryParams(paramsToSign, apiSecret);

    return {
      cloudName,
      apiKey,
      timestamp,
      folder: input.folder,
      publicId,
      allowedFormats,
      signature,
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    };
  }

  async confirmUpload(input: ConfirmImageAssetInput, adminId: string) {
    const { cloudName } = getCloudinaryConfig(this.env);
    if (!input.secureUrl.startsWith(`https://res.cloudinary.com/${cloudName}/`)) {
      throw Errors.badRequest(
        'Image URL does not belong to the configured Cloudinary cloud.',
        'INVALID_IMAGE_SOURCE'
      );
    }

    const existing = await this.imageRepo.findByPublicId(input.publicId);
    if (existing) {
      return {
        id: existing.id,
        publicId: existing.public_id,
        folder: existing.folder,
        secureUrl: existing.secure_url,
        width: existing.width,
        height: existing.height,
        format: existing.format,
        resourceType: existing.resource_type,
        bytes: existing.bytes,
        createdAt: existing.created_at,
      };
    }

    const id = crypto.randomUUID();
    const created = await this.imageRepo.create({
      id,
      publicId: input.publicId,
      folder: input.folder,
      secureUrl: input.secureUrl,
      width: input.width,
      height: input.height,
      format: input.format,
      resourceType: input.resourceType,
      bytes: input.bytes,
      adminId,
    });

    if (!created) throw Errors.internal();

    await this.auditService.log({
      adminId,
      actionType: 'IMAGE_UPLOADED',
      resourceType: 'image_asset',
      resourceId: created.id,
      metadata: { folder: created.folder, publicId: created.public_id, bytes: created.bytes },
    });

    return {
      id: created.id,
      publicId: created.public_id,
      folder: created.folder,
      secureUrl: created.secure_url,
      width: created.width,
      height: created.height,
      format: created.format,
      resourceType: created.resource_type,
      bytes: created.bytes,
      createdAt: created.created_at,
    };
  }

  async deleteAsset(input: DeleteImageAssetInput, adminId: string) {
    const asset = input.assetId
      ? await this.imageRepo.findById(input.assetId)
      : input.publicId
        ? await this.imageRepo.findByPublicId(input.publicId)
        : null;

    if (!asset) {
      throw Errors.notFound('Image asset not found.');
    }

    const ref = await this.imageRepo.isAssetReferenced(asset.secure_url);
    if (ref.inUse) {
      throw Errors.conflict(
        ref.reason ?? 'Image cannot be deleted while it is referenced by shop content.',
        'IMAGE_IN_USE'
      );
    }

    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig(this.env);
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = await signCloudinaryParams(
      {
        public_id: asset.public_id,
        timestamp,
      },
      apiSecret
    );

    const form = new URLSearchParams();
    form.set('public_id', asset.public_id);
    form.set('timestamp', String(timestamp));
    form.set('api_key', apiKey);
    form.set('signature', signature);

    const destroyResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      }
    );

    if (!destroyResponse.ok) {
      throw Errors.badRequest('Failed to remove image from Cloudinary storage.', 'CLOUDINARY_DELETE_FAILED');
    }

    await this.imageRepo.deleteById(asset.id);
    await this.auditService.log({
      adminId,
      actionType: 'IMAGE_DELETED',
      resourceType: 'image_asset',
      resourceId: asset.id,
      metadata: { publicId: asset.public_id, folder: asset.folder },
    });

    return { deleted: true, id: asset.id };
  }
}
