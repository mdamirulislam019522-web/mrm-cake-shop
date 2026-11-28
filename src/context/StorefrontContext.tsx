import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CATEGORIES } from '../data/categories';
import { PRODUCTS } from '../data/products';
import { TESTIMONIALS } from '../data/testimonials';
import { ApiBannerDto, fetchPublicBanners } from '../lib/api/banners';
import { fetchPublicCategories } from '../lib/api/categories';
import { fetchPublicProducts } from '../lib/api/products';
import { fetchPublicReviews } from '../lib/api/reviews';
import { fetchPublicShopSettings } from '../lib/api/settings';
import {
  DEFAULT_RESOLVED_SETTINGS,
  mapApiCategoryToCategory,
  mapApiProductToProduct,
  mapApiReviewToTestimonial,
  mapShopSettingsDto,
  ResolvedShopSettings,
} from '../lib/storefront';
import { Category, Product, Testimonial } from '../types';

interface StorefrontContextValue {
  products: Product[];
  categories: Category[];
  banners: ApiBannerDto[];
  testimonials: Testimonial[];
  shopSettings: ResolvedShopSettings;
  loading: boolean;
  isLiveCatalog: boolean;
  refreshStorefront: () => Promise<void>;
}

const StorefrontContext = createContext<StorefrontContextValue | undefined>(undefined);

export function StorefrontProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [banners, setBanners] = useState<ApiBannerDto[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(TESTIMONIALS);
  const [shopSettings, setShopSettings] = useState<ResolvedShopSettings>(
    DEFAULT_RESOLVED_SETTINGS
  );
  const [loading, setLoading] = useState(true);
  const [isLiveCatalog, setIsLiveCatalog] = useState(false);

  const refreshStorefront = useCallback(async () => {
    const [prodRes, catRes, bannerRes, reviewRes, settingsRes] = await Promise.allSettled([
      fetchPublicProducts(),
      fetchPublicCategories(),
      fetchPublicBanners(),
      fetchPublicReviews(),
      fetchPublicShopSettings(),
    ]);

    if (prodRes.status === 'fulfilled' && prodRes.value.length > 0) {
      setProducts(prodRes.value.map(mapApiProductToProduct));
      setIsLiveCatalog(true);
    } else {
      setProducts(PRODUCTS);
      setIsLiveCatalog(false);
    }

    if (catRes.status === 'fulfilled' && catRes.value.length > 0) {
      setCategories(catRes.value.map(mapApiCategoryToCategory));
    } else {
      setCategories(CATEGORIES);
    }

    if (bannerRes.status === 'fulfilled') {
      setBanners(bannerRes.value.filter((b) => b.isActive));
    }

    if (reviewRes.status === 'fulfilled' && reviewRes.value.length > 0) {
      setTestimonials(reviewRes.value.map(mapApiReviewToTestimonial));
    } else {
      setTestimonials(TESTIMONIALS);
    }

    if (settingsRes.status === 'fulfilled') {
      setShopSettings(mapShopSettingsDto(settingsRes.value));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshStorefront();
  }, [refreshStorefront]);

  const value = useMemo(
    () => ({
      products,
      categories,
      banners,
      testimonials,
      shopSettings,
      loading,
      isLiveCatalog,
      refreshStorefront,
    }),
    [products, categories, banners, testimonials, shopSettings, loading, isLiveCatalog, refreshStorefront]
  );

  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error('useStorefront must be used within StorefrontProvider');
  }
  return ctx;
}
