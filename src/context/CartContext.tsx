import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BRAND_CONFIG } from '../config/brand';
import { resolveVariantForSelection } from '../lib/storefront';
import { CakeSize, CartItem, EggOption, Product } from '../types';

const CART_STORAGE_KEY = 'maison_cake_cart_v1';

interface AddToCartParams {
  product: Product;
  size: CakeSize;
  flavour: string;
  eggOption: EggOption;
  quantity?: number;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  deliveryCharge: number;
  estimatedTotal: number;
  addToCart: (params: AddToCartParams) => void;
  removeFromCart: (cartKey: string) => void;
  updateQuantity: (cartKey: string, nextQty: number) => void;
  updateItemSize: (cartKey: string, nextSize: CakeSize) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function buildCartKey(productId: string, size: CakeSize, flavour: string, eggOption: EggOption): string {
  return `${productId}__${size}__${flavour}__${eggOption}`;
}

function readStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => readStoredCart());

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [items]);

  const addToCart = useCallback(({ product, size, flavour, eggOption, quantity = 1 }: AddToCartParams) => {
    const resolved = resolveVariantForSelection(product, size, flavour, eggOption);
    const unitPrice = resolved.unitPrice;
    const cartKey = buildCartKey(product.id, size, flavour, eggOption);
    const primaryImage = product.images[0];

    setItems((prev) => {
      const existing = prev.find((item) => item.cartKey === cartKey);
      if (existing) {
        return prev.map((item) =>
          item.cartKey === cartKey
            ? {
                ...item,
                quantity: item.quantity + quantity,
                unitPrice,
                variantId: resolved.variantId ?? item.variantId,
              }
            : item
        );
      }
      const nextItem: CartItem = {
        cartKey,
        productId: product.id,
        variantId: resolved.variantId,
        slug: product.slug,
        name: product.name,
        imageUrl: primaryImage?.url ?? '',
        imageAlt: primaryImage?.alt ?? product.name,
        size,
        flavour,
        eggOption,
        unitPrice,
        quantity,
        sizePricing: product.sizePricing,
        variants: product.variants,
      };
      return [...prev, nextItem];
    });
  }, []);

  const removeFromCart = useCallback((cartKey: string) => {
    setItems((prev) => prev.filter((item) => item.cartKey !== cartKey));
  }, []);

  const updateQuantity = useCallback((cartKey: string, nextQty: number) => {
    if (nextQty <= 0) {
      setItems((prev) => prev.filter((item) => item.cartKey !== cartKey));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.cartKey === cartKey ? { ...item, quantity: Math.min(nextQty, 20) } : item
      )
    );
  }, []);

  const updateItemSize = useCallback((cartKey: string, nextSize: CakeSize) => {
    setItems((prev) => {
      const target = prev.find((item) => item.cartKey === cartKey);
      if (!target || target.size === nextSize) return prev;

      const tier = target.sizePricing.find((t) => t.size === nextSize);
      const matchedVariant = target.variants?.find(
        (v) =>
          v.size === nextSize &&
          v.flavour.toLowerCase() === target.flavour.toLowerCase() &&
          v.eggType === target.eggOption
      ) ?? target.variants?.find((v) => v.size === nextSize);

      const baseTierPrice =
        target.sizePricing.find((t) => t.size === target.size)?.price ?? target.unitPrice;
      const currentVariantAdd =
        target.variants?.find((v) => v.id === target.variantId)?.additionalPrice ?? 0;
      const inferredBase = Math.max(0, baseTierPrice - currentVariantAdd);

      const nextPrice = matchedVariant
        ? inferredBase + matchedVariant.additionalPrice
        : tier
        ? tier.price
        : target.unitPrice;
      const nextKey = buildCartKey(target.productId, nextSize, target.flavour, target.eggOption);

      const duplicate = prev.find((item) => item.cartKey === nextKey);
      if (duplicate) {
        return prev
          .filter((item) => item.cartKey !== cartKey)
          .map((item) =>
            item.cartKey === nextKey
              ? { ...item, quantity: item.quantity + target.quantity }
              : item
          );
      }

      return prev.map((item) =>
        item.cartKey === cartKey
          ? {
              ...item,
              cartKey: nextKey,
              size: nextSize,
              unitPrice: nextPrice,
              variantId: matchedVariant?.id ?? item.variantId,
            }
          : item
      );
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const summary = useMemo(() => {
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const deliveryCharge =
      subtotal === 0
        ? 0
        : subtotal >= BRAND_CONFIG.delivery.freeThreshold
        ? 0
        : BRAND_CONFIG.delivery.defaultCharge;
    const estimatedTotal = subtotal + deliveryCharge;
    return { totalItems, subtotal, deliveryCharge, estimatedTotal };
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      ...summary,
      addToCart,
      removeFromCart,
      updateQuantity,
      updateItemSize,
      clearCart,
    }),
    [items, summary, addToCart, removeFromCart, updateQuantity, updateItemSize, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
}
