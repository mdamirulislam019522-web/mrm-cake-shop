import { apiRequest } from './client';

export interface ApiShopSettingsDto {
  shopName: string;
  tagline: string;
  logoUrl: string;
  brandDescription: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  district: string;
  businessHours: string;
  openingTime: string;
  closingTime: string;
  closedDays: string;
  deliverySettings: {
    insideDhakaFeePaisa: number;
    outsideDhakaFeePaisa: number;
    freeDeliveryThresholdPaisa: number;
  };
  deliveryAreas: string[];
  minimumOrderPaisa: number;
  deliveryAvailable: boolean;
  paymentSettings: {
    cashOnDelivery: boolean;
    bkash: boolean;
    nagad: boolean;
  };
  paymentInstructions: string;
  socialLinks: {
    instagram: string;
    facebook: string;
  };
  currency: string;
  defaultLanguage: 'en' | 'bn';
  updatedAt?: string;
}

export async function fetchPublicShopSettings(): Promise<ApiShopSettingsDto> {
  return apiRequest<ApiShopSettingsDto>('/api/public/shop');
}

export async function fetchAdminShopSettings(): Promise<ApiShopSettingsDto> {
  const data = await apiRequest<{ settings: ApiShopSettingsDto }>('/api/admin/shop-settings');
  return data.settings;
}

export async function updateAdminShopSettings(
  payload: Omit<ApiShopSettingsDto, 'currency' | 'updatedAt'>
): Promise<ApiShopSettingsDto> {
  const data = await apiRequest<{ settings: ApiShopSettingsDto }>('/api/admin/shop-settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.settings;
}
