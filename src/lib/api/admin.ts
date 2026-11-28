import { apiRequest } from './client';

export interface AuditLogEntryDto {
  id: string;
  adminId: string | null;
  actionType: string;
  resourceType: string;
  resourceId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminDashboardSummaryDto {
  metrics: {
    totalOrders: number;
    todayOrders: number;
    pendingOrders: number;
    confirmedOrders: number;
    deliveredOrders: number;
    totalRevenuePaisa: number;
    totalProducts: number;
    activeProducts: number;
    pendingCustomRequests: number;
  };
  statusBreakdown: { status: string; count: number }[];
  bestsellingCakes: {
    name: string;
    slug: string;
    units_sold: number;
    gross_paisa: number;
  }[];
  recentOrders: {
    id: string;
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    totalPaisa: number;
    paymentMethod: string;
    paymentStatus: string;
    orderStatus: string;
    deliveryDate: string;
    createdAt: string;
  }[];
  recentAuditLogs: AuditLogEntryDto[];
}

export async function fetchAdminDashboard(params?: {
  dateFrom?: string;
  dateTo?: string;
}): Promise<AdminDashboardSummaryDto> {
  const qs = new URLSearchParams();
  if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
  if (params?.dateTo) qs.set('dateTo', params.dateTo);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest<AdminDashboardSummaryDto>(`/api/admin/dashboard${query}`);
}

export async function fetchAdminAuditLogs(): Promise<AuditLogEntryDto[]> {
  const data = await apiRequest<{ logs: AuditLogEntryDto[] }>('/api/admin/audit-logs');
  return data.logs;
}
