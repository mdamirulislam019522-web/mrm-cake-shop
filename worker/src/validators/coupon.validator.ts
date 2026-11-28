import { Errors } from '../utils/errors';

const COUPON_CODE_REGEX = /^[A-Z0-9-]{3,32}$/;

export interface CouponInput {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minimumOrderPaisa: number;
  isActive: boolean;
  startsAt: string | null;
  expiresAt: string | null;
}

export interface ValidateCouponApplyInput {
  code: string;
  subtotalPaisa: number;
}

function parseOptionalIsoDate(raw: unknown, field: string): string | null {
  if (raw === undefined || raw === null || raw === '') return null;
  if (typeof raw !== 'string') {
    throw Errors.badRequest(`${field} must be a valid date string.`, 'VALIDATION_ERROR');
  }
  const trimmed = raw.trim();
  const ms = Date.parse(trimmed);
  if (Number.isNaN(ms)) {
    throw Errors.badRequest(`${field} must be a valid ISO date.`, 'VALIDATION_ERROR');
  }
  return new Date(ms).toISOString();
}

export function validateCouponInput(body: unknown): CouponInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid coupon payload.', 'VALIDATION_ERROR');
  }

  const r = body as Record<string, unknown>;
  const code = typeof r.code === 'string' ? r.code.trim().toUpperCase() : '';
  const discountType = r.discountType === 'percentage' ? 'percentage' : r.discountType === 'fixed' ? 'fixed' : null;
  const discountValue = r.discountValue;
  const minimumOrderPaisa = typeof r.minimumOrderPaisa === 'number' ? r.minimumOrderPaisa : 0;

  if (!COUPON_CODE_REGEX.test(code)) {
    throw Errors.badRequest(
      'Coupon code must be 3 to 32 uppercase letters, numbers, or hyphens.',
      'VALIDATION_ERROR'
    );
  }
  if (!discountType) {
    throw Errors.badRequest('discountType must be percentage or fixed.', 'VALIDATION_ERROR');
  }
  if (typeof discountValue !== 'number' || !Number.isInteger(discountValue) || discountValue <= 0) {
    throw Errors.badRequest('discountValue must be a positive integer.', 'VALIDATION_ERROR');
  }
  if (discountType === 'percentage' && discountValue > 100) {
    throw Errors.badRequest('Percentage discount cannot exceed 100%.', 'VALIDATION_ERROR');
  }
  if (discountType === 'fixed' && discountValue > 10_000_000) {
    throw Errors.badRequest('Fixed discount exceeds maximum limit.', 'VALIDATION_ERROR');
  }
  if (!Number.isInteger(minimumOrderPaisa) || minimumOrderPaisa < 0 || minimumOrderPaisa > 100_000_000) {
    throw Errors.badRequest('minimumOrderPaisa must be a non-negative integer.', 'VALIDATION_ERROR');
  }

  const startsAt = parseOptionalIsoDate(r.startsAt, 'startsAt');
  const expiresAt = parseOptionalIsoDate(r.expiresAt, 'expiresAt');
  if (startsAt && expiresAt && Date.parse(expiresAt) < Date.parse(startsAt)) {
    throw Errors.badRequest('expiresAt must be after startsAt.', 'VALIDATION_ERROR');
  }

  return {
    code,
    discountType,
    discountValue,
    minimumOrderPaisa,
    isActive: typeof r.isActive === 'boolean' ? r.isActive : true,
    startsAt,
    expiresAt,
  };
}

export function validateApplyCouponInput(body: unknown): ValidateCouponApplyInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid coupon check payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;
  const code = typeof r.code === 'string' ? r.code.trim().toUpperCase() : '';
  const subtotalPaisa = r.subtotalPaisa;

  if (!COUPON_CODE_REGEX.test(code)) {
    throw Errors.badRequest('Invalid coupon code format.', 'VALIDATION_ERROR');
  }
  if (typeof subtotalPaisa !== 'number' || !Number.isInteger(subtotalPaisa) || subtotalPaisa < 0) {
    throw Errors.badRequest('subtotalPaisa must be a non-negative integer.', 'VALIDATION_ERROR');
  }

  return { code, subtotalPaisa };
}
