import { apiRequest } from './client';

export interface ApiCouponDto {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minimumOrderPaisa: number;
  isActive: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CouponPayload {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minimumOrderPaisa: number;
  isActive: boolean;
  startsAt: string | null;
  expiresAt: string | null;
}

export async function validatePublicCoupon(
  code: string,
  subtotalPaisa: number
): Promise<{ coupon: ApiCouponDto; discountPaisa: number }> {
  return apiRequest('/api/public/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotalPaisa }),
  });
}

export async function fetchAdminCoupons(): Promise<ApiCouponDto[]> {
  const data = await apiRequest<{ coupons: ApiCouponDto[] }>('/api/admin/coupons');
  return data.coupons;
}

export async function createAdminCoupon(payload: CouponPayload): Promise<ApiCouponDto> {
  const data = await apiRequest<{ coupon: ApiCouponDto }>('/api/admin/coupons', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.coupon;
}

export async function updateAdminCoupon(
  id: string,
  payload: CouponPayload
): Promise<ApiCouponDto> {
  const data = await apiRequest<{ coupon: ApiCouponDto }>(
    `/api/admin/coupons/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.coupon;
}

export async function deleteAdminCoupon(id: string): Promise<{ deleted: boolean; id: string }> {
  return apiRequest(`/api/admin/coupons/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
