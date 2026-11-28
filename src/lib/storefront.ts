import { BRAND_CONFIG } from '../config/brand';
import { MEDIA_ASSETS } from '../data/media';
import { ApiBannerDto } from './api/banners';
import { ApiCategoryDto } from './api/categories';
import { ApiProductDto } from './api/products';
import { ApiReviewDto } from './api/reviews';
import { ApiShopSettingsDto } from './api/settings';
import {
  CakeSize,
  Category,
  EggOption,
  MediaAsset,
  Product,
  ProductSizePrice,
  ProductVariantInfo,
  Testimonial,
} from '../types';

const SERVINGS_BY_SIZE: Record<CakeSize, string> = {
  '0.5 lb': '3–4 slices',
  '1 lb': '6–8 slices',
  '2 lb': '12–16 slices',
  '3 lb': '18–24 slices',
};

const SIZE_ORDER: CakeSize[] = ['0.5 lb', '1 lb', '2 lb', '3 lb'];

export interface ResolvedShopSettings {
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
  deliveryInsideDhaka: number;
  deliveryOutsideDhaka: number;
  freeDeliveryThreshold: number;
  deliveryAreas: string[];
  minimumOrderBdt: number;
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
}

export const DEFAULT_RESOLVED_SETTINGS: ResolvedShopSettings = {
  shopName: BRAND_CONFIG.name,
  tagline: BRAND_CONFIG.tagline,
  logoUrl: '',
  brandDescription:
    'Handcrafted celebration cakes, petite bento creations, and artisanal pastries baked fresh to order in Bangladesh.',
  phone: BRAND_CONFIG.contactPlaceholders.phone,
  whatsappNumber: BRAND_CONFIG.contactPlaceholders.whatsapp,
  email: BRAND_CONFIG.contactPlaceholders.email,
  address: BRAND_CONFIG.contactPlaceholders.address,
  district: 'Dhaka',
  businessHours: BRAND_CONFIG.contactPlaceholders.hours,
  openingTime: '10:00',
  closingTime: '21:00',
  closedDays: '',
  deliveryInsideDhaka: BRAND_CONFIG.delivery.insideDhaka,
  deliveryOutsideDhaka: BRAND_CONFIG.delivery.outsideDhaka,
  freeDeliveryThreshold: BRAND_CONFIG.delivery.freeThreshold,
  deliveryAreas: ['Banani', 'Gulshan', 'Dhanmondi', 'Uttara', 'Bashundhara R/A', 'Mirpur'],
  minimumOrderBdt: 0,
  deliveryAvailable: true,
  paymentSettings: {
    cashOnDelivery: true,
    bkash: true,
    nagad: true,
  },
  paymentInstructions:
    'For Manual bKash or Nagad orders, send your order total and enter your Transaction ID below. Our atelier confirms every transfer before baking.',
  socialLinks: {
    instagram: BRAND_CONFIG.contactPlaceholders.instagramUrl,
    facebook: BRAND_CONFIG.contactPlaceholders.facebookUrl,
  },
};

export function paisaToBdt(paisa: number | null | undefined): number {
  if (typeof paisa !== 'number' || !Number.isFinite(paisa)) return 0;
  return Math.round(paisa / 100);
}

export function mapShopSettingsDto(dto: ApiShopSettingsDto): ResolvedShopSettings {
  return {
    shopName: dto.shopName || DEFAULT_RESOLVED_SETTINGS.shopName,
    tagline: dto.tagline || DEFAULT_RESOLVED_SETTINGS.tagline,
    logoUrl: dto.logoUrl || '',
    brandDescription: dto.brandDescription || DEFAULT_RESOLVED_SETTINGS.brandDescription,
    phone: dto.phone || DEFAULT_RESOLVED_SETTINGS.phone,
    whatsappNumber: dto.whatsappNumber || dto.phone || DEFAULT_RESOLVED_SETTINGS.whatsappNumber,
    email: dto.email || DEFAULT_RESOLVED_SETTINGS.email,
    address: dto.address || DEFAULT_RESOLVED_SETTINGS.address,
    district: dto.district || 'Dhaka',
    businessHours: dto.businessHours || DEFAULT_RESOLVED_SETTINGS.businessHours,
    openingTime: dto.openingTime || '10:00',
    closingTime: dto.closingTime || '21:00',
    closedDays: dto.closedDays || '',
    deliveryInsideDhaka: paisaToBdt(dto.deliverySettings.insideDhakaFeePaisa),
    deliveryOutsideDhaka: paisaToBdt(dto.deliverySettings.outsideDhakaFeePaisa),
    freeDeliveryThreshold: paisaToBdt(dto.deliverySettings.freeDeliveryThresholdPaisa),
    deliveryAreas:
      Array.isArray(dto.deliveryAreas) && dto.deliveryAreas.length > 0
        ? dto.deliveryAreas
        : DEFAULT_RESOLVED_SETTINGS.deliveryAreas,
    minimumOrderBdt: paisaToBdt(dto.minimumOrderPaisa),
    deliveryAvailable: dto.deliveryAvailable !== false,
    paymentSettings: {
      cashOnDelivery: dto.paymentSettings?.cashOnDelivery ?? true,
      bkash: dto.paymentSettings?.bkash ?? true,
      nagad: dto.paymentSettings?.nagad ?? true,
    },
    paymentInstructions:
      dto.paymentInstructions || DEFAULT_RESOLVED_SETTINGS.paymentInstructions,
    socialLinks: {
      instagram: dto.socialLinks?.instagram || DEFAULT_RESOLVED_SETTINGS.socialLinks.instagram,
      facebook: dto.socialLinks?.facebook || DEFAULT_RESOLVED_SETTINGS.socialLinks.facebook,
    },
  };
}

export function mapApiProductToProduct(dto: ApiProductDto): Product {
  const basePrice = paisaToBdt(dto.basePricePaisa);
  const originalPrice =
    dto.originalPricePaisa && dto.originalPricePaisa > dto.basePricePaisa
      ? paisaToBdt(dto.originalPricePaisa)
      : undefined;

  const rawUrls = [dto.thumbnailUrl, ...(dto.gallery ?? [])].filter(
    (u): u is string => typeof u === 'string' && u.trim().length > 0
  );
  const uniqueUrls = Array.from(new Set(rawUrls));
  const images: MediaAsset[] =
    uniqueUrls.length > 0
      ? uniqueUrls.map((url, idx) => ({
          id: `${dto.id}-img-${idx}`,
          url,
          alt: idx === 0 ? dto.name : `${dto.name} — view ${idx + 1}`,
        }))
      : [MEDIA_ASSETS.vanillaCloud];

  const availableVariants: ProductVariantInfo[] = (dto.variants ?? [])
    .filter((v) => v.isAvailable !== false)
    .map((v) => ({
      id: v.id,
      size: v.size,
      flavour: v.flavour,
      eggType: v.eggType,
      additionalPrice: paisaToBdt(v.additionalPricePaisa),
      isAvailable: v.isAvailable,
    }));

  // Group sizes from available variants so ProductCard, Cart, and Size selector have accurate tiers
  const sizePricingMap = new Map<CakeSize, ProductSizePrice>();
  for (const variant of availableVariants) {
    const candidatePrice = Math.max(0, basePrice + variant.additionalPrice);
    const existing = sizePricingMap.get(variant.size);
    if (!existing || candidatePrice < existing.price) {
      sizePricingMap.set(variant.size, {
        size: variant.size,
        price: candidatePrice,
        originalPrice:
          originalPrice !== undefined
            ? Math.max(candidatePrice, originalPrice + variant.additionalPrice)
            : undefined,
        servings: SERVINGS_BY_SIZE[variant.size] ?? '6–8 slices',
      });
    }
  }

  const sizePricing: ProductSizePrice[] =
    sizePricingMap.size > 0
      ? SIZE_ORDER.filter((s) => sizePricingMap.has(s)).map((s) => sizePricingMap.get(s)!)
      : [
          {
            size: '1 lb',
            price: basePrice,
            originalPrice,
            servings: SERVINGS_BY_SIZE['1 lb'],
          },
        ];

  const flavours = Array.from(
    new Set(availableVariants.map((v) => v.flavour).filter((f) => f.trim().length > 0))
  );
  if (flavours.length === 0) {
    flavours.push('Signature Patisserie');
  }

  const eggOptionsSet = new Set<EggOption>();
  for (const v of availableVariants) {
    eggOptionsSet.add(v.eggType);
  }
  const eggOptions: EggOption[] =
    eggOptionsSet.size > 0 ? Array.from(eggOptionsSet) : ['With Egg', 'Eggless'];

  return {
    id: dto.id,
    slug: dto.slug,
    name: dto.name,
    categorySlug: dto.categorySlug || 'cakes',
    categoryName: dto.categoryName || 'Artisanal Cakes',
    shortDescription: dto.shortDescription || dto.description.slice(0, 140),
    description: dto.description,
    basePrice,
    originalPrice,
    sizePricing,
    flavours,
    eggOptions,
    variants: availableVariants.length > 0 ? availableVariants : undefined,
    reviews: dto.reviews,
    images,
    isBestseller: dto.isBestseller,
    isFeatured: dto.isFeatured,
    inStock: dto.isAvailable,
    leadTimeHours: dto.preparationTimeHours || 12,
    ingredientsSummary:
      'Prepared fresh to order with Belgian couverture, cultured butter, and real vanilla.',
    createdAt: dto.createdAt,
  };
}

export function mapApiCategoryToCategory(dto: ApiCategoryDto): Category {
  const count = typeof dto.productCount === 'number' ? dto.productCount : null;
  return {
    id: dto.id,
    slug: dto.slug,
    name: dto.name,
    description: dto.description || 'Handcrafted daily in our Dhaka patisserie.',
    image: {
      id: `${dto.id}-cat-img`,
      url: dto.imageUrl || MEDIA_ASSETS.strawberryHero.url,
      alt: dto.name,
    },
    itemCountLabel:
      count !== null
        ? `${count} ${count === 1 ? 'creation' : 'creations'}`
        : 'Curated selection',
  };
}

export function mapApiReviewToTestimonial(dto: ApiReviewDto): Testimonial {
  return {
    id: dto.id,
    firstName: dto.customerName,
    location: 'Verified Patron',
    rating: dto.rating,
    reviewText: dto.reviewText,
    productName: dto.productName || undefined,
    isDemo: false,
  };
}

export function resolveVariantForSelection(
  product: Product,
  size: CakeSize,
  flavour: string,
  eggOption: EggOption
): { variantId?: string; unitPrice: number } {
  if (product.variants && product.variants.length > 0) {
    const exact = product.variants.find(
      (v) =>
        v.size === size &&
        v.flavour.toLowerCase() === flavour.toLowerCase() &&
        v.eggType === eggOption
    );
    if (exact) {
      return {
        variantId: exact.id,
        unitPrice: Math.max(0, product.basePrice + exact.additionalPrice),
      };
    }

    const bySizeAndEgg = product.variants.find(
      (v) => v.size === size && v.eggType === eggOption
    );
    if (bySizeAndEgg) {
      return {
        variantId: bySizeAndEgg.id,
        unitPrice: Math.max(0, product.basePrice + bySizeAndEgg.additionalPrice),
      };
    }

    const bySize = product.variants.find((v) => v.size === size);
    if (bySize) {
      return {
        variantId: bySize.id,
        unitPrice: Math.max(0, product.basePrice + bySize.additionalPrice),
      };
    }
  }

  const tier =
    product.sizePricing.find((t) => t.size === size) ?? product.sizePricing[0];
  return {
    unitPrice: tier ? tier.price : product.basePrice,
  };
}

export function sanitizeLinkHref(rawUrl: string | null | undefined, fallback = '/cakes'): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('//')) return fallback;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // ignore invalid URL
  }
  return fallback;
}

export function formatBannerNotice(banner: ApiBannerDto | undefined): ApiBannerDto | null {
  if (!banner || !banner.isActive) return null;
  return banner;
}
