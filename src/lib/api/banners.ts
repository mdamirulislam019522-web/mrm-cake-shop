import { apiRequest } from './client';

export interface ApiBannerDto {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  buttonText: string;
  buttonLink: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface BannerPayload {
  title: string;
  subtitle: string;
  imageUrl: string;
  buttonText: string;
  buttonLink: string;
  isActive: boolean;
  sortOrder: number;
}

export async function fetchPublicBanners(): Promise<ApiBannerDto[]> {
  const data = await apiRequest<{ banners: ApiBannerDto[] }>('/api/public/banners');
  return data.banners;
}

export async function fetchAdminBanners(): Promise<ApiBannerDto[]> {
  const data = await apiRequest<{ banners: ApiBannerDto[] }>('/api/admin/banners');
  return data.banners;
}

export async function createAdminBanner(payload: BannerPayload): Promise<ApiBannerDto> {
  const data = await apiRequest<{ banner: ApiBannerDto }>('/api/admin/banners', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.banner;
}

export async function updateAdminBanner(
  id: string,
  payload: BannerPayload
): Promise<ApiBannerDto> {
  const data = await apiRequest<{ banner: ApiBannerDto }>(
    `/api/admin/banners/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.banner;
}

export async function deleteAdminBanner(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest(`/api/admin/banners/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
