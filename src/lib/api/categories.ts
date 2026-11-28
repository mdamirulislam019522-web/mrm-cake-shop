import { apiRequest } from './client';

export interface ApiCategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isActive?: boolean;
  sortOrder: number;
  productCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryPayload {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
}

export async function fetchPublicCategories(): Promise<ApiCategoryDto[]> {
  const data = await apiRequest<{ categories: ApiCategoryDto[] }>('/api/public/categories');
  return data.categories;
}

export async function fetchAdminCategories(): Promise<ApiCategoryDto[]> {
  const data = await apiRequest<{ categories: ApiCategoryDto[] }>('/api/admin/categories');
  return data.categories;
}

export async function createAdminCategory(payload: CategoryPayload): Promise<ApiCategoryDto> {
  const data = await apiRequest<{ category: ApiCategoryDto }>('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.category;
}

export async function updateAdminCategory(
  id: string,
  payload: CategoryPayload
): Promise<ApiCategoryDto> {
  const data = await apiRequest<{ category: ApiCategoryDto }>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.category;
}

export async function deleteAdminCategory(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}
