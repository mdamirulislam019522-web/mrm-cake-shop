import { Errors } from '../utils/errors';
import { validatePublicReferenceUrl } from '../utils/url';

const BD_PHONE_REGEX = /^(?:\+?880|0)1[3-9]\d{8}$/;

export const ALLOWED_ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
] as const;

export type OrderStatus = (typeof ALLOWED_ORDER_STATUSES)[number];

export const ALLOWED_PAYMENT_METHODS = [
  'Cash on Delivery',
  'Manual bKash',
  'Manual Nagad',
] as const;

export type PaymentMethod = (typeof ALLOWED_PAYMENT_METHODS)[number];

export const ALLOWED_PAYMENT_STATUSES = [
  'Unpaid',
  'Pending Verification',
  'Paid',
  'Failed',
  'Refunded',
] as const;

export type PaymentStatus = (typeof ALLOWED_PAYMENT_STATUSES)[number];

export const ALLOWED_CUSTOM_REQUEST_STATUSES = [
  'New',
  'Reviewing',
  'Quoted',
  'Accepted',
  'Rejected',
  'Completed',
] as const;

export type CustomRequestStatus = (typeof ALLOWED_CUSTOM_REQUEST_STATUSES)[number];

export interface CreateOrderItemInput {
  productId: string;
  variantId?: string;
  size: string;
  flavour: string;
  eggType: 'With Egg' | 'Eggless';
  quantity: number;
}

export interface CreateOrderInput {
  fullName: string;
  phone: string;
  district: string;
  area: string;
  deliveryAddress: string;
  deliveryDate: string;
  deliveryTime: string;
  paymentMethod: PaymentMethod;
  transactionReference: string;
  couponCode?: string;
  orderNotes: string;
  idempotencyKey?: string;
  items: CreateOrderItemInput[];
}

export interface TrackOrderInput {
  orderNumber: string;
  phone: string;
}

export interface CreateCustomRequestInput {
  customerName: string;
  phone: string;
  cakeType: string;
  cakeSize: string;
  flavour: string;
  eggType: 'With Egg' | 'Eggless';
  deliveryDate: string;
  deliveryAddress: string;
  referenceImageUrl: string | null;
  specialInstructions: string;
}

export interface UpdateOrderStatusInput {
  orderStatus: OrderStatus;
  internalNotes?: string;
  note?: string;
}

export interface VerifyPaymentInput {
  paymentStatus: PaymentStatus;
  transactionReference?: string;
  notes?: string;
}

export interface UpdateCustomRequestInput {
  status: CustomRequestStatus;
  internalNotes?: string;
  note?: string;
}

export function normalizeBdPhone(raw: string): string {
  const digitsOnly = raw.replace(/[\s\-()]/g, '');
  if (!BD_PHONE_REGEX.test(digitsOnly)) {
    throw Errors.badRequest(
      'Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).',
      'INVALID_PHONE'
    );
  }
  if (digitsOnly.startsWith('+880')) {
    return `0${digitsOnly.slice(4)}`;
  }
  if (digitsOnly.startsWith('880')) {
    return `0${digitsOnly.slice(3)}`;
  }
  return digitsOnly;
}

// Reference image URL validation delegated to validatePublicReferenceUrl in utils/url.ts

export function validateCreateOrderInput(body: unknown): CreateOrderInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid checkout payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;

  const fullName = typeof r.fullName === 'string' ? r.fullName.trim() : '';
  const phoneRaw = typeof r.phone === 'string' ? r.phone.trim() : '';
  const district = typeof r.district === 'string' ? r.district.trim() : '';
  const area = typeof r.area === 'string' ? r.area.trim() : '';
  const deliveryAddress = typeof r.deliveryAddress === 'string' ? r.deliveryAddress.trim() : '';
  const deliveryDate = typeof r.deliveryDate === 'string' ? r.deliveryDate.trim() : '';
  const deliveryTime = typeof r.deliveryTime === 'string' ? r.deliveryTime.trim() : '';
  const paymentMethod = typeof r.paymentMethod === 'string' ? r.paymentMethod.trim() : '';
  const transactionReference =
    typeof r.transactionReference === 'string' ? r.transactionReference.trim().slice(0, 80) : '';
  const couponCode =
    typeof r.couponCode === 'string' && r.couponCode.trim()
      ? r.couponCode.trim().toUpperCase().slice(0, 32)
      : undefined;
  const orderNotes = typeof r.orderNotes === 'string' ? r.orderNotes.trim().slice(0, 500) : '';
  const idempotencyKey =
    typeof r.idempotencyKey === 'string' && r.idempotencyKey.trim()
      ? r.idempotencyKey.trim().slice(0, 80)
      : undefined;

  if (fullName.length < 2 || fullName.length > 100) {
    throw Errors.badRequest('Full name must be 2 to 100 characters.', 'VALIDATION_ERROR');
  }
  const phone = normalizeBdPhone(phoneRaw);
  if (district.length < 2 || district.length > 60) {
    throw Errors.badRequest('District is required.', 'VALIDATION_ERROR');
  }
  if (area.length < 2 || area.length > 80) {
    throw Errors.badRequest('Delivery area is required.', 'VALIDATION_ERROR');
  }
  if (deliveryAddress.length < 6 || deliveryAddress.length > 300) {
    throw Errors.badRequest('Full delivery address is required.', 'VALIDATION_ERROR');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) {
    throw Errors.badRequest('Valid deliveryDate (YYYY-MM-DD) is required.', 'VALIDATION_ERROR');
  }
  if (deliveryTime.length < 3 || deliveryTime.length > 60) {
    throw Errors.badRequest('Delivery time slot is required.', 'VALIDATION_ERROR');
  }
  if (!(ALLOWED_PAYMENT_METHODS as readonly string[]).includes(paymentMethod)) {
    throw Errors.badRequest('Unsupported payment method.', 'VALIDATION_ERROR');
  }
  if ((paymentMethod === 'Manual bKash' || paymentMethod === 'Manual Nagad') && transactionReference.length < 4) {
    throw Errors.badRequest(
      `Please enter your ${paymentMethod.replace('Manual ', '')} transaction reference ID.`,
      'VALIDATION_ERROR'
    );
  }

  if (!Array.isArray(r.items) || r.items.length === 0 || r.items.length > 25) {
    throw Errors.badRequest('Order must contain 1 to 25 items.', 'VALIDATION_ERROR');
  }

  const items: CreateOrderItemInput[] = r.items.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw Errors.badRequest(`Order item ${idx + 1} is invalid.`, 'VALIDATION_ERROR');
    }
    const i = item as Record<string, unknown>;
    const productId = typeof i.productId === 'string' ? i.productId.trim() : '';
    const variantId =
      typeof i.variantId === 'string' && i.variantId.trim() ? i.variantId.trim().slice(0, 64) : undefined;
    const size = typeof i.size === 'string' ? i.size.trim() : '1 lb';
    const flavour = typeof i.flavour === 'string' ? i.flavour.trim() : 'Signature';
    const eggType = i.eggType === 'Eggless' ? 'Eggless' : 'With Egg';
    const quantity = i.quantity;

    if (!productId || productId.length > 64) {
      throw Errors.badRequest(`Item ${idx + 1}: productId is required.`, 'VALIDATION_ERROR');
    }
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      throw Errors.badRequest(`Item ${idx + 1}: quantity must be between 1 and 50.`, 'VALIDATION_ERROR');
    }

    return {
      productId,
      variantId,
      size: size.slice(0, 20),
      flavour: flavour.slice(0, 60),
      eggType,
      quantity,
    };
  });

  return {
    fullName,
    phone,
    district,
    area,
    deliveryAddress,
    deliveryDate,
    deliveryTime,
    paymentMethod: paymentMethod as PaymentMethod,
    transactionReference,
    couponCode,
    orderNotes,
    idempotencyKey,
    items,
  };
}

export function validateTrackOrderInput(body: unknown): TrackOrderInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid order tracking payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;
  const orderNumber = typeof r.orderNumber === 'string' ? r.orderNumber.trim().toUpperCase() : '';
  const phoneRaw = typeof r.phone === 'string' ? r.phone.trim() : '';

  if (orderNumber.length < 4 || orderNumber.length > 40) {
    throw Errors.badRequest('Valid order number is required.', 'VALIDATION_ERROR');
  }
  const phone = normalizeBdPhone(phoneRaw);
  return { orderNumber, phone };
}

export function validateCreateCustomRequestInput(body: unknown): CreateCustomRequestInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid custom request payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;
  const customerName = typeof r.customerName === 'string' ? r.customerName.trim() : '';
  const phone = normalizeBdPhone(typeof r.phone === 'string' ? r.phone.trim() : '');
  const cakeType = typeof r.cakeType === 'string' ? r.cakeType.trim() : '';
  const cakeSize = typeof r.cakeSize === 'string' ? r.cakeSize.trim() : '';
  const flavour = typeof r.flavour === 'string' ? r.flavour.trim() : '';
  const eggType = r.eggType === 'Eggless' ? 'Eggless' : 'With Egg';
  const deliveryDate = typeof r.deliveryDate === 'string' ? r.deliveryDate.trim() : '';
  const deliveryAddress = typeof r.deliveryAddress === 'string' ? r.deliveryAddress.trim() : '';
  const specialInstructions =
    typeof r.specialInstructions === 'string' ? r.specialInstructions.trim().slice(0, 1200) : '';

  if (customerName.length < 2 || customerName.length > 100) {
    throw Errors.badRequest('Customer name must be 2 to 100 characters.', 'VALIDATION_ERROR');
  }
  if (cakeType.length < 2 || cakeType.length > 80) {
    throw Errors.badRequest('Cake type or occasion is required.', 'VALIDATION_ERROR');
  }
  if (cakeSize.length < 2 || cakeSize.length > 40) {
    throw Errors.badRequest('Cake size is required.', 'VALIDATION_ERROR');
  }
  if (flavour.length < 2 || flavour.length > 60) {
    throw Errors.badRequest('Flavour is required.', 'VALIDATION_ERROR');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate)) {
    throw Errors.badRequest('Valid deliveryDate (YYYY-MM-DD) is required.', 'VALIDATION_ERROR');
  }
  if (deliveryAddress.length < 6 || deliveryAddress.length > 300) {
    throw Errors.badRequest('Delivery address is required.', 'VALIDATION_ERROR');
  }

  return {
    customerName,
    phone,
    cakeType,
    cakeSize,
    flavour,
    eggType,
    deliveryDate,
    deliveryAddress,
    referenceImageUrl: validatePublicReferenceUrl(r.referenceImageUrl),
    specialInstructions,
  };
}

export function validateUpdateOrderStatusInput(body: unknown): UpdateOrderStatusInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid order update payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;
  const orderStatus = typeof r.orderStatus === 'string' ? r.orderStatus.trim() : '';
  if (!(ALLOWED_ORDER_STATUSES as readonly string[]).includes(orderStatus)) {
    throw Errors.badRequest('Invalid order status.', 'VALIDATION_ERROR');
  }

  return {
    orderStatus: orderStatus as OrderStatus,
    internalNotes:
      typeof r.internalNotes === 'string' ? r.internalNotes.trim().slice(0, 1000) : undefined,
    note: typeof r.note === 'string' ? r.note.trim().slice(0, 400) : undefined,
  };
}

export function validateVerifyPaymentInput(body: unknown): VerifyPaymentInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid payment verification payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;
  const paymentStatus = typeof r.paymentStatus === 'string' ? r.paymentStatus.trim() : '';
  if (!(ALLOWED_PAYMENT_STATUSES as readonly string[]).includes(paymentStatus)) {
    throw Errors.badRequest('Invalid payment status.', 'VALIDATION_ERROR');
  }

  return {
    paymentStatus: paymentStatus as PaymentStatus,
    transactionReference:
      typeof r.transactionReference === 'string'
        ? r.transactionReference.trim().slice(0, 80)
        : undefined,
    notes: typeof r.notes === 'string' ? r.notes.trim().slice(0, 500) : undefined,
  };
}

export function validateUpdateCustomRequestInput(body: unknown): UpdateCustomRequestInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid custom request update payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;
  const status = typeof r.status === 'string' ? r.status.trim() : '';
  if (!(ALLOWED_CUSTOM_REQUEST_STATUSES as readonly string[]).includes(status)) {
    throw Errors.badRequest('Invalid custom request status.', 'VALIDATION_ERROR');
  }

  return {
    status: status as CustomRequestStatus,
    internalNotes:
      typeof r.internalNotes === 'string' ? r.internalNotes.trim().slice(0, 1000) : undefined,
    note: typeof r.note === 'string' ? r.note.trim().slice(0, 400) : undefined,
  };
}
