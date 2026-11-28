import { BRAND_CONFIG } from '../config/brand';

export function formatBDT(amount: number): string {
  return `${BRAND_CONFIG.currencySymbol}${Math.round(amount).toLocaleString('en-BD')}`;
}

export function isValidBangladeshMobile(value: string): boolean {
  const cleaned = value.replace(/[\s-]/g, '');
  return /^(\+?88)?01[3-9]\d{8}$/.test(cleaned);
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
