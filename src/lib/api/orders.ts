import { apiRequest } from './client';

export type OrderStatusType =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready for Delivery'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethodType = 'Cash on Delivery' | 'Manual bKash' | 'Manual Nagad';
export type PaymentStatusType =
  | 'Unpaid'
  | 'Pending Verification'
  | 'Paid'
  | 'Failed'
  | 'Refunded';

export type CustomRequestStatusType =
  | 'New'
  | 'Reviewing'
  | 'Quoted'
  | 'Accepted'
  | 'Rejected'
  | 'Completed';

export interface ApiOrderSummaryDto {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  district: string;
  area: string;
  deliveryDate: string;
  deliveryTime: string;
  paymentMethod: PaymentMethodType | string;
  paymentStatus: PaymentStatusType | string;
  couponCode: string | null;
  subtotalPaisa: number;
  deliveryChargePaisa: number;
  discountPaisa: number;
  totalPaisa: number;
  orderNotes: string;
  internalNotes?: string;
  orderStatus: OrderStatusType | string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiOrderItemDto {
  id: string;
  productId: string | null;
  productName: string;
  productSlug: string;
  variantId?: string | null;
  size: string;
  flavour: string;
  eggType: 'With Egg' | 'Eggless';
  unitPricePaisa: number;
  quantity: number;
  lineTotalPaisa: number;
}

export interface ApiOrderStatusHistoryDto {
  id: string;
  previousStatus: string | null;
  newStatus: string;
  note: string;
  changedByAdminId?: string | null;
  createdAt: string;
}

export interface ApiPaymentTransactionDto {
  id: string;
  paymentMethod: string;
  paymentStatus: string;
  transactionReference: string;
  amountPaisa: number;
  verifiedByAdminId: string | null;
  verifiedAt: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiAdminOrderDetailsDto {
  order: ApiOrderSummaryDto;
  items: ApiOrderItemDto[];
  statusHistory: ApiOrderStatusHistoryDto[];
  paymentTransactions: ApiPaymentTransactionDto[];
}

export interface ApiCustomerDirectoryDto {
  id: string;
  fullName: string;
  phone: string;
  totalOrders: number;
  completedOrders: number;
  latestOrderAt: string | null;
}

export interface ApiCustomRequestDto {
  id: string;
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
  internalNotes: string;
  status: CustomRequestStatusType | string;
  createdAt: string;
  updatedAt: string;
  notes?: {
    id: string;
    note: string;
    adminId: string | null;
    createdAt: string;
  }[];
}

export async function submitPublicOrder(payload: {
  fullName: string;
  phone: string;
  district: string;
  area: string;
  deliveryAddress: string;
  deliveryDate: string;
  deliveryTime: string;
  paymentMethod: PaymentMethodType;
  transactionReference: string;
  couponCode?: string;
  orderNotes: string;
  idempotencyKey: string;
  items: {
    productId: string;
    variantId?: string;
    size: string;
    flavour: string;
    eggType: 'With Egg' | 'Eggless';
    quantity: number;
  }[];
}): Promise<{ order: ApiOrderSummaryDto; items: ApiOrderItemDto[]; deduplicated: boolean }> {
  return apiRequest('/api/public/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function trackPublicOrder(
  orderNumber: string,
  phone: string
): Promise<{
  order: ApiOrderSummaryDto;
  items: ApiOrderItemDto[];
  statusHistory: ApiOrderStatusHistoryDto[];
}> {
  return apiRequest('/api/public/orders/track', {
    method: 'POST',
    body: JSON.stringify({ orderNumber, phone }),
  });
}

export async function submitCustomCakeRequest(payload: {
  customerName: string;
  phone: string;
  cakeType: string;
  cakeSize: string;
  flavour: string;
  eggType: 'With Egg' | 'Eggless';
  deliveryDate: string;
  deliveryAddress: string;
  referenceImageUrl?: string;
  specialInstructions: string;
}): Promise<{ request: ApiCustomRequestDto; message: string }> {
  return apiRequest('/api/public/custom-requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminOrders(filters?: {
  search?: string;
  status?: string;
  date?: string;
}): Promise<ApiOrderSummaryDto[]> {
  const qs = new URLSearchParams();
  if (filters?.search) qs.set('search', filters.search);
  if (filters?.status && filters.status !== 'All') qs.set('status', filters.status);
  if (filters?.date) qs.set('date', filters.date);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  const data = await apiRequest<{ orders: ApiOrderSummaryDto[] }>(`/api/admin/orders${query}`);
  return data.orders;
}

export async function fetchAdminOrderDetails(orderId: string): Promise<ApiAdminOrderDetailsDto> {
  return apiRequest<ApiAdminOrderDetailsDto>(`/api/admin/orders/${encodeURIComponent(orderId)}`);
}

export async function updateAdminOrderStatus(
  orderId: string,
  payload: { orderStatus: OrderStatusType; internalNotes?: string; note?: string }
): Promise<ApiAdminOrderDetailsDto> {
  return apiRequest<ApiAdminOrderDetailsDto>(
    `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
}

export async function verifyAdminOrderPayment(
  orderId: string,
  payload: {
    paymentStatus: PaymentStatusType;
    transactionReference?: string;
    notes?: string;
  }
): Promise<ApiAdminOrderDetailsDto> {
  return apiRequest<ApiAdminOrderDetailsDto>(
    `/api/admin/orders/${encodeURIComponent(orderId)}/payment`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
}

export async function fetchAdminCustomers(search?: string): Promise<ApiCustomerDirectoryDto[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  const data = await apiRequest<{ customers: ApiCustomerDirectoryDto[] }>(
    `/api/admin/customers${query}`
  );
  return data.customers;
}

export async function fetchAdminCustomRequests(): Promise<ApiCustomRequestDto[]> {
  const data = await apiRequest<{ customRequests: ApiCustomRequestDto[] }>(
    '/api/admin/custom-requests'
  );
  return data.customRequests;
}

export async function updateAdminCustomRequest(
  id: string,
  payload: { status: CustomRequestStatusType; internalNotes?: string; note?: string }
): Promise<ApiCustomRequestDto> {
  const data = await apiRequest<{ customRequest: ApiCustomRequestDto }>(
    `/api/admin/custom-requests/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.customRequest;
}
