import { PermissionGroup, RequestContext, ShopPermission } from '../types/api';
import { Errors } from '../utils/errors';

const ROLE_PERMISSIONS: Record<PermissionGroup, ReadonlySet<ShopPermission>> = {
  PUBLIC: new Set<ShopPermission>(['shop:read_public']),
  SHOP_ADMIN: new Set<ShopPermission>([
    'shop:read_public',
    'admin:dashboard:read',
    'admin:products:read',
    'admin:products:write',
    'admin:categories:read',
    'admin:categories:write',
    'admin:settings:read',
    'admin:settings:write',
    'admin:orders:read',
    'admin:orders:write',
    'admin:payments:verify',
    'admin:customers:read',
    'admin:custom_requests:read',
    'admin:custom_requests:write',
    'admin:coupons:read',
    'admin:coupons:write',
    'admin:reviews:read',
    'admin:reviews:write',
    'admin:banners:read',
    'admin:banners:write',
    'admin:images:sign',
    'admin:images:delete',
    'admin:audit:read',
  ]),
  // Infrastructure Owner privileges are strictly outside the Shop Admin application API
  INFRASTRUCTURE_OWNER: new Set<ShopPermission>(),
};

export function hasPermission(role: PermissionGroup, permission: ShopPermission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}

export function requirePermission(ctx: RequestContext, permission: ShopPermission): void {
  if (!ctx.auth) {
    throw Errors.unauthorized('Authentication required.');
  }

  if (ctx.auth.role !== 'SHOP_ADMIN' || !hasPermission(ctx.auth.role, permission)) {
    throw Errors.forbidden('You do not have permission to perform this action.');
  }
}
