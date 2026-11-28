import { D1Database } from '../types/env';
import { ShopSettingsInput } from '../validators/settings.validator';

export interface ShopSettingsRow {
  id: string;
  shop_name: string;
  tagline: string;
  logo_url: string | null;
  brand_description: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  address: string;
  district: string;
  business_hours: string;
  opening_time: string;
  closing_time: string;
  closed_days: string;
  delivery_settings_json: string;
  delivery_areas_json: string;
  minimum_order_paisa: number;
  delivery_available: number;
  payment_settings_json: string;
  payment_instructions: string;
  social_links_json: string;
  currency: string;
  default_language: string;
  created_at: string;
  updated_at: string;
}

export class ShopSettingsRepository {
  constructor(private readonly db: D1Database) {}

  async getDefault(): Promise<ShopSettingsRow | null> {
    return this.db
      .prepare("SELECT * FROM shop_settings WHERE id = 'default' LIMIT 1")
      .first<ShopSettingsRow>();
  }

  async upsertDefault(input: ShopSettingsInput, nowIso: string): Promise<ShopSettingsRow | null> {
    await this.db
      .prepare(
        `INSERT INTO shop_settings (
           id, shop_name, tagline, logo_url, brand_description,
           phone, whatsapp_number, email, address, district,
           business_hours, opening_time, closing_time, closed_days,
           delivery_settings_json, delivery_areas_json, minimum_order_paisa, delivery_available,
           payment_settings_json, payment_instructions, social_links_json,
           currency, default_language, created_at, updated_at
         ) VALUES (
           'default', ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9,
           ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20,
           'BDT', ?21, ?22, ?22
         )
         ON CONFLICT(id) DO UPDATE SET
           shop_name = excluded.shop_name,
           tagline = excluded.tagline,
           logo_url = excluded.logo_url,
           brand_description = excluded.brand_description,
           phone = excluded.phone,
           whatsapp_number = excluded.whatsapp_number,
           email = excluded.email,
           address = excluded.address,
           district = excluded.district,
           business_hours = excluded.business_hours,
           opening_time = excluded.opening_time,
           closing_time = excluded.closing_time,
           closed_days = excluded.closed_days,
           delivery_settings_json = excluded.delivery_settings_json,
           delivery_areas_json = excluded.delivery_areas_json,
           minimum_order_paisa = excluded.minimum_order_paisa,
           delivery_available = excluded.delivery_available,
           payment_settings_json = excluded.payment_settings_json,
           payment_instructions = excluded.payment_instructions,
           social_links_json = excluded.social_links_json,
           default_language = excluded.default_language,
           updated_at = excluded.updated_at`
      )
      .bind(
        input.shopName,
        input.tagline,
        input.logoUrl,
        input.brandDescription,
        input.phone,
        input.whatsappNumber,
        input.email,
        input.address,
        input.district,
        input.businessHours,
        input.openingTime,
        input.closingTime,
        input.closedDays,
        JSON.stringify(input.deliverySettings),
        JSON.stringify(input.deliveryAreas),
        input.minimumOrderPaisa,
        input.deliveryAvailable ? 1 : 0,
        JSON.stringify(input.paymentSettings),
        input.paymentInstructions,
        JSON.stringify(input.socialLinks),
        input.defaultLanguage,
        nowIso
      )
      .run();

    return this.getDefault();
  }
}
