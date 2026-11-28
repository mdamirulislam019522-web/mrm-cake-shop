import { Errors } from '../utils/errors';
import { validateAdminMediaUrl, validateSafeSocialUrl } from '../utils/url';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ShopSettingsInput {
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
  defaultLanguage: 'en' | 'bn';
}

export function validateShopSettingsInput(
  body: unknown,
  options?: { cloudName?: string }
): ShopSettingsInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid shop settings payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;

  const shopName = typeof r.shopName === 'string' ? r.shopName.trim() : '';
  const tagline = typeof r.tagline === 'string' ? r.tagline.trim() : '';
  const brandDescription =
    typeof r.brandDescription === 'string' ? r.brandDescription.trim().slice(0, 600) : '';
  const phone = typeof r.phone === 'string' ? r.phone.trim() : '';
  const whatsappNumber = typeof r.whatsappNumber === 'string' ? r.whatsappNumber.trim() : '';
  const email = typeof r.email === 'string' ? r.email.trim().toLowerCase() : '';
  const address = typeof r.address === 'string' ? r.address.trim() : '';
  const district = typeof r.district === 'string' ? r.district.trim() : 'Dhaka';
  const businessHours = typeof r.businessHours === 'string' ? r.businessHours.trim() : '';
  const openingTime = typeof r.openingTime === 'string' ? r.openingTime.trim().slice(0, 30) : '10:00 AM';
  const closingTime = typeof r.closingTime === 'string' ? r.closingTime.trim().slice(0, 30) : '09:00 PM';
  const closedDays = typeof r.closedDays === 'string' ? r.closedDays.trim().slice(0, 80) : 'Open Daily';

  if (shopName.length < 2 || shopName.length > 80) {
    throw Errors.badRequest('Shop name must be 2 to 80 characters.', 'VALIDATION_ERROR');
  }
  if (tagline.length > 160) {
    throw Errors.badRequest('Tagline cannot exceed 160 characters.', 'VALIDATION_ERROR');
  }
  if (phone.length < 6 || phone.length > 40) {
    throw Errors.badRequest('Valid phone number is required.', 'VALIDATION_ERROR');
  }
  if (whatsappNumber.length < 6 || whatsappNumber.length > 40) {
    throw Errors.badRequest('Valid WhatsApp number is required.', 'VALIDATION_ERROR');
  }
  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    throw Errors.badRequest('Valid shop email is required.', 'VALIDATION_ERROR');
  }
  if (address.length < 4 || address.length > 300) {
    throw Errors.badRequest('Shop address must be 4 to 300 characters.', 'VALIDATION_ERROR');
  }
  if (businessHours.length < 3 || businessHours.length > 120) {
    throw Errors.badRequest('Business hours are required.', 'VALIDATION_ERROR');
  }

  const ds = (r.deliverySettings && typeof r.deliverySettings === 'object'
    ? r.deliverySettings
    : {}) as Record<string, unknown>;

  const insideDhakaFeePaisa = ds.insideDhakaFeePaisa;
  const outsideDhakaFeePaisa = ds.outsideDhakaFeePaisa;
  const freeDeliveryThresholdPaisa = ds.freeDeliveryThresholdPaisa;

  for (const [k, v] of [
    ['insideDhakaFeePaisa', insideDhakaFeePaisa],
    ['outsideDhakaFeePaisa', outsideDhakaFeePaisa],
    ['freeDeliveryThresholdPaisa', freeDeliveryThresholdPaisa],
  ] as const) {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 10_000_000) {
      throw Errors.badRequest(`${k} must be a non-negative integer.`, 'VALIDATION_ERROR');
    }
  }

  const minimumOrderPaisa =
    typeof r.minimumOrderPaisa === 'number' ? r.minimumOrderPaisa : 0;
  if (!Number.isInteger(minimumOrderPaisa) || minimumOrderPaisa < 0 || minimumOrderPaisa > 10_000_000) {
    throw Errors.badRequest('minimumOrderPaisa must be a non-negative integer.', 'VALIDATION_ERROR');
  }

  const deliveryAreas = Array.isArray(r.deliveryAreas)
    ? r.deliveryAreas
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim().slice(0, 60))
        .slice(0, 50)
    : ['Dhaka Metro', 'Gulshan', 'Banani', 'Dhanmondi', 'Uttara', 'Mirpur'];

  const deliveryAvailable =
    typeof r.deliveryAvailable === 'boolean' ? r.deliveryAvailable : true;

  const ps = (r.paymentSettings && typeof r.paymentSettings === 'object'
    ? r.paymentSettings
    : {}) as Record<string, unknown>;

  const paymentInstructions =
    typeof r.paymentInstructions === 'string' ? r.paymentInstructions.trim().slice(0, 600) : '';

  const sl = (r.socialLinks && typeof r.socialLinks === 'object'
    ? r.socialLinks
    : {}) as Record<string, unknown>;

  const defaultLanguage = r.defaultLanguage === 'bn' ? 'bn' : 'en';

  return {
    shopName,
    tagline,
    logoUrl: validateAdminMediaUrl(r.logoUrl, 'logoUrl', options?.cloudName, false),
    brandDescription,
    phone,
    whatsappNumber,
    email,
    address,
    district: district.slice(0, 60) || 'Dhaka',
    businessHours,
    openingTime,
    closingTime,
    closedDays,
    deliverySettings: {
      insideDhakaFeePaisa: insideDhakaFeePaisa as number,
      outsideDhakaFeePaisa: outsideDhakaFeePaisa as number,
      freeDeliveryThresholdPaisa: freeDeliveryThresholdPaisa as number,
    },
    deliveryAreas,
    minimumOrderPaisa,
    deliveryAvailable,
    paymentSettings: {
      cashOnDelivery: typeof ps.cashOnDelivery === 'boolean' ? ps.cashOnDelivery : true,
      bkash: typeof ps.bkash === 'boolean' ? ps.bkash : true,
      nagad: typeof ps.nagad === 'boolean' ? ps.nagad : true,
    },
    paymentInstructions,
    socialLinks: {
      instagram: validateSafeSocialUrl(sl.instagram, 'instagram'),
      facebook: validateSafeSocialUrl(sl.facebook, 'facebook'),
    },
    defaultLanguage,
  };
}
