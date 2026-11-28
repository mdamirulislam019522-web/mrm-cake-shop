import { apiRequest } from './client';

export interface ApiProductVariantDto {
  id: string;
  size: '0.5 lb' | '1 lb' | '2 lb' | '3 lb';
  flavour: string;
  eggType: 'With Egg' | 'Eggless';
  additionalPricePaisa: number;
  isAvailable: boolean;
}

export interface ApiProductReviewDto {
  id: string;
  customerName: string;
  rating: number;
  reviewText: string;
  createdAt: string;
}

export interface ApiProductDto {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  thumbnailUrl: string;
  gallery: string[];
  basePricePaisa: number;
  originalPricePaisa: number | null;
  isFeatured: boolean;
  isBestseller: boolean;
  isAvailable: boolean;
  preparationTimeHours: number;
  variants: ApiProductVariantDto[];
  reviews?: ApiProductReviewDto[];
  createdAt: string;
  updatedAt?: string;
}

export interface ProductPayload {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  thumbnailUrl: string;
  gallery: string[];
  basePricePaisa: number;
  originalPricePaisa?: number | null;
  isFeatured: boolean;
  isBestseller: boolean;
  isAvailable: boolean;
  preparationTime: number;
  variants: {
    id?: string;
    size: '0.5 lb' | '1 lb' | '2 lb' | '3 lb';
    flavour: string;
    eggType: 'With Egg' | 'Eggless';
    additionalPricePaisa: number;
    isAvailable: boolean;
  }[];
}

export async function fetchPublicProducts(categorySlug?: string): Promise<ApiProductDto[]> {
  const query = categorySlug ? `?category=${encodeURIComponent(categorySlug)}` : '';
  const data = await apiRequest<{ products: ApiProductDto[] }>(`/api/public/products${query}`);
  return data.products;
}

export async function fetchPublicProductBySlug(slug: string): Promise<ApiProductDto> {
  const data = await apiRequest<{ product: ApiProductDto }>(
    `/api/public/products/${encodeURIComponent(slug)}`
  );
  return data.product;
}

export async function fetchAdminProducts(): Promise<ApiProductDto[]> {
  const data = await apiRequest<{ products: ApiProductDto[] }>('/api/admin/products');
  return data.products;
}

export async function createAdminProduct(payload: ProductPayload): Promise<ApiProductDto> {
  const data = await apiRequest<{ product: ApiProductDto }>('/api/admin/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.product;
}

export async function updateAdminProduct(
  id: string,
  payload: ProductPayload
): Promise<ApiProductDto> {
  const data = await apiRequest<{ product: ApiProductDto }>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.product;
}

export async function deleteAdminProduct(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}
