import { apiRequest } from './client';

export interface ApiReviewDto {
  id: string;
  customerName: string;
  productId: string;
  productName: string;
  rating: number;
  reviewText: string;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function fetchPublicReviews(productId?: string): Promise<ApiReviewDto[]> {
  const qs = productId ? `?productId=${encodeURIComponent(productId)}` : '';
  const data = await apiRequest<{ reviews: ApiReviewDto[] }>(`/api/public/reviews${qs}`);
  return data.reviews;
}

export async function submitPublicReview(payload: {
  customerName: string;
  productId: string;
  rating: number;
  reviewText: string;
}): Promise<{ submitted: boolean; id: string; message: string }> {
  return apiRequest('/api/public/reviews', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminReviews(): Promise<ApiReviewDto[]> {
  const data = await apiRequest<{ reviews: ApiReviewDto[] }>('/api/admin/reviews');
  return data.reviews;
}

export async function moderateAdminReview(
  id: string,
  isApproved: boolean
): Promise<ApiReviewDto> {
  const data = await apiRequest<{ review: ApiReviewDto }>(
    `/api/admin/reviews/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ isApproved }),
    }
  );
  return data.review;
}
