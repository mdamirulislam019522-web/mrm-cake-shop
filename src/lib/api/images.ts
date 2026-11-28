import { apiRequest } from './client';

export type CloudinaryFolder =
  | 'maison-cake/products'
  | 'maison-cake/categories'
  | 'maison-cake/banners'
  | 'maison-cake/custom-requests'
  | 'maison-cake/brand';

export interface SignedUploadPayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: CloudinaryFolder;
  publicId: string;
  allowedFormats: string;
  signature: string;
  uploadUrl: string;
}

export interface ApiImageAssetDto {
  id: string;
  publicId: string;
  folder: CloudinaryFolder;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  resourceType: string;
  bytes: number;
  createdAt: string;
}

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function fetchAdminImages(folder?: CloudinaryFolder): Promise<ApiImageAssetDto[]> {
  const qs = folder ? `?folder=${encodeURIComponent(folder)}` : '';
  const data = await apiRequest<{ images: ApiImageAssetDto[] }>(`/api/admin/images${qs}`);
  return data.images;
}

export async function uploadImageToCloudinary(
  file: File,
  folder: CloudinaryFolder,
  onProgress?: (percent: number) => void
): Promise<ApiImageAssetDto> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.has(ext) && !file.type.startsWith('image/')) {
    throw new Error('Only JPG, JPEG, PNG, and WEBP image files are permitted.');
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image file size must be between 1 byte and 5 MB.');
  }

  const format = ALLOWED_EXTENSIONS.has(ext)
    ? ext
    : file.type === 'image/png'
      ? 'png'
      : file.type === 'image/webp'
        ? 'webp'
        : 'jpg';

  const signed = await apiRequest<SignedUploadPayload>('/api/admin/images/sign', {
    method: 'POST',
    body: JSON.stringify({
      folder,
      format,
      bytes: file.size,
    }),
  });

  const cloudinaryResponse = await new Promise<{
    public_id: string;
    secure_url: string;
    width: number;
    height: number;
    format: string;
    resource_type: string;
    bytes: number;
  }>((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', signed.apiKey);
    formData.append('timestamp', String(signed.timestamp));
    formData.append('signature', signed.signature);
    formData.append('folder', signed.folder);
    formData.append('public_id', signed.publicId);
    formData.append('allowed_formats', signed.allowedFormats);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', signed.uploadUrl, true);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.min(95, Math.round((evt.loaded / evt.total) * 95)));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          reject(new Error('Invalid response received from Cloudinary.'));
        }
      } else {
        reject(new Error('Image upload to Cloudinary failed. Please try again.'));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during Cloudinary image upload.'));
    xhr.send(formData);
  });

  if (onProgress) onProgress(98);

  const confirmed = await apiRequest<{ asset: ApiImageAssetDto }>('/api/admin/images/confirm', {
    method: 'POST',
    body: JSON.stringify({
      publicId: cloudinaryResponse.public_id,
      folder,
      secureUrl: cloudinaryResponse.secure_url,
      width: cloudinaryResponse.width ?? 0,
      height: cloudinaryResponse.height ?? 0,
      format: cloudinaryResponse.format ?? format,
      resourceType: cloudinaryResponse.resource_type ?? 'image',
      bytes: cloudinaryResponse.bytes ?? file.size,
    }),
  });

  if (onProgress) onProgress(100);
  return confirmed.asset;
}

export async function deleteAdminImage(params: {
  assetId?: string;
  publicId?: string;
}): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>('/api/admin/images/delete', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}
