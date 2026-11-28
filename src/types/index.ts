export type CakeSize = '0.5 lb' | '1 lb' | '2 lb' | '3 lb';

export type EggOption = 'With Egg' | 'Eggless';

export interface MediaAsset {
  id: string;
  url: string;
  alt: string;
  cloudinaryPublicId?: string;
}

export interface ProductSizePrice {
  size: CakeSize;
  price: number;
  originalPrice?: number;
  servings: string;
}

export interface ProductVariantInfo {
  id: string;
  size: CakeSize;
  flavour: string;
  eggType: EggOption;
  additionalPrice: number;
  isAvailable: boolean;
}

export interface ProductReviewInfo {
  id: string;
  customerName: string;
  rating: number;
  reviewText: string;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  shortDescription: string;
  description: string;
  basePrice: number;
  originalPrice?: number;
  sizePricing: ProductSizePrice[];
  flavours: string[];
  eggOptions: EggOption[];
  variants?: ProductVariantInfo[];
  reviews?: ProductReviewInfo[];
  images: MediaAsset[];
  isBestseller: boolean;
  isFeatured: boolean;
  inStock: boolean;
  leadTimeHours: number;
  ingredientsSummary: string;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: MediaAsset;
  itemCountLabel: string;
}

export interface Testimonial {
  id: string;
  firstName: string;
  location: string;
  rating: number;
  reviewText: string;
  productName?: string;
  isDemo?: boolean;
}

export interface CartItem {
  cartKey: string;
  productId: string;
  variantId?: string;
  slug: string;
  name: string;
  imageUrl: string;
  imageAlt: string;
  size: CakeSize;
  flavour: string;
  eggOption: EggOption;
  unitPrice: number;
  quantity: number;
  sizePricing: ProductSizePrice[];
  variants?: ProductVariantInfo[];
}

export type PaymentMethod = 'Cash on Delivery' | 'bKash' | 'Nagad';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready for Delivery'
  | 'Out for Delivery'
  | 'Delivered';

export interface DemoOrderTracking {
  orderId: string;
  customerName: string;
  mobile: string;
  district: string;
  area: string;
  itemsSummary: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  currentStatus: OrderStatus;
  estimatedDelivery: string;
  steps: {
    status: OrderStatus;
    label: string;
    note: string;
    timeLabel?: string;
  }[];
}

export interface AdminOrder {
  id: string;
  customerName: string;
  mobile: string;
  area: string;
  itemsCount: number;
  summary: string;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  deliveryDate: string;
  createdAt: string;
}

export interface CustomCakeRequestItem {
  id: string;
  customerName: string;
  mobile: string;
  cakeType: string;
  size: CakeSize;
  flavour: string;
  eggOption: EggOption;
  deliveryDate: string;
  status: 'New Inquiry' | 'Quoted' | 'Confirmed';
  notes: string;
}

export interface AdminCoupon {
  id: string;
  code: string;
  discountLabel: string;
  minOrder: number;
  expiry: string;
  active: boolean;
}

export interface AdminReview {
  id: string;
  customerFirstName: string;
  productName: string;
  rating: number;
  comment: string;
  published: boolean;
}

export interface AdminBanner {
  id: string;
  title: string;
  placement: string;
  active: boolean;
  ctaText: string;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  businessHours: string;
  deliveryInsideDhaka: number;
  deliveryOutsideDhaka: number;
  freeDeliveryThreshold: number;
}
