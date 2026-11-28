export type PermissionGroup = 'PUBLIC' | 'SHOP_ADMIN' | 'INFRASTRUCTURE_OWNER';

export type ShopPermission =
  | 'shop:read_public'
  | 'admin:dashboard:read'
  | 'admin:products:read'
  | 'admin:products:write'
  | 'admin:categories:read'
  | 'admin:categories:write'
  | 'admin:settings:read'
  | 'admin:settings:write'
  | 'admin:orders:read'
  | 'admin:orders:write'
  | 'admin:payments:verify'
  | 'admin:customers:read'
  | 'admin:custom_requests:read'
  | 'admin:custom_requests:write'
  | 'admin:coupons:read'
  | 'admin:coupons:write'
  | 'admin:reviews:read'
  | 'admin:reviews:write'
  | 'admin:banners:read'
  | 'admin:banners:write'
  | 'admin:images:sign'
  | 'admin:images:delete'
  | 'admin:audit:read';

export interface AdminRecord {
  id: string;
  email: string;
  password_hash: string;
  password_salt: string;
  is_active: number;
  created_at: string;
  updated_at: string;
  last_login_at: string | null;
}

export interface SessionRecord {
  id: string;
  admin_id: string;
  token_hash: string;
  csrf_token_hash: string;
  expires_at: string;
  created_at: string;
  last_activity_at: string;
}

export interface AuthenticatedAdmin {
  adminId: string;
  email: string;
  role: 'SHOP_ADMIN';
  sessionId: string;
  csrfTokenHash: string;
  lastLoginAt: string | null;
}

export interface RequestContext {
  request: Request;
  env: import('./env').Env;
  url: URL;
  params: Record<string, string>;
  auth?: AuthenticatedAdmin;
  clientIp: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}
