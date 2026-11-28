import { ShopSettingsRepository, ShopSettingsRow } from '../repositories/shopSettings.repository';
import { Errors } from '../utils/errors';
import { ShopSettingsInput } from '../validators/settings.validator';
import { AuditService } from './audit.service';

function parseJsonValue<T>(raw: string | undefined | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function mapSettings(row: ShopSettingsRow) {
  return {
    shopName: row.shop_name,
    tagline: row.tagline,
    logoUrl: row.logo_url ?? '',
    brandDescription: row.brand_description ?? '',
    phone: row.phone,
    whatsappNumber: row.whatsapp_number,
    email: row.email,
    address: row.address,
    district: row.district,
    businessHours: row.business_hours,
    openingTime: row.opening_time ?? '10:00 AM',
    closingTime: row.closing_time ?? '09:00 PM',
    closedDays: row.closed_days ?? 'Open Daily',
    deliverySettings: parseJsonValue(row.delivery_settings_json, {
      insideDhakaFeePaisa: 12000,
      outsideDhakaFeePaisa: 22000,
      freeDeliveryThresholdPaisa: 350000,
    }),
    deliveryAreas: parseJsonValue<string[]>(row.delivery_areas_json, [
      'Dhaka Metro',
      'Gulshan',
      'Banani',
      'Dhanmondi',
      'Uttara',
      'Mirpur',
    ]),
    minimumOrderPaisa: Number(row.minimum_order_paisa ?? 0),
    deliveryAvailable: (row.delivery_available ?? 1) === 1,
    paymentSettings: parseJsonValue(row.payment_settings_json, {
      cashOnDelivery: true,
      bkash: true,
      nagad: true,
    }),
    paymentInstructions: row.payment_instructions ?? '',
    socialLinks: parseJsonValue(row.social_links_json, {
      instagram: '',
      facebook: '',
    }),
    currency: row.currency,
    defaultLanguage: row.default_language === 'bn' ? ('bn' as const) : ('en' as const),
    updatedAt: row.updated_at,
  };
}

export class ShopSettingsService {
  constructor(
    private readonly settingsRepo: ShopSettingsRepository,
    private readonly auditService: AuditService
  ) {}

  async getPublicShopInfo() {
    const row = await this.settingsRepo.getDefault();
    if (!row) {
      throw Errors.notFound('Shop configuration not found.');
    }
    return mapSettings(row);
  }

  async getAdminSettings() {
    return this.getPublicShopInfo();
  }

  async updateAdminSettings(input: ShopSettingsInput, adminId: string) {
    const nowIso = new Date().toISOString();
    const updated = await this.settingsRepo.upsertDefault(input, nowIso);
    if (!updated) throw Errors.internal();

    await this.auditService.log({
      adminId,
      actionType: 'SETTINGS_UPDATED',
      resourceType: 'shop_settings',
      resourceId: 'default',
      metadata: {
        shopName: updated.shop_name,
        deliveryAvailable: input.deliveryAvailable,
      },
    });

    return mapSettings(updated);
  }
}
