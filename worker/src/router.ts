import { requireAuthentication } from './middleware/authentication';
import { requirePermission } from './middleware/authorization';
import { parseJsonBodyWithLimit } from './middleware/bodyLimit';
import { requireCsrfProtection, validateAllowedOrigin } from './middleware/csrf';
import { RateLimitMiddleware } from './middleware/rateLimit';
import { AdminRepository } from './repositories/admin.repository';
import { AuditRepository } from './repositories/audit.repository';
import { BannerRepository } from './repositories/banner.repository';
import { CategoryRepository } from './repositories/category.repository';
import { CouponRepository } from './repositories/coupon.repository';
import { CustomerRepository } from './repositories/customer.repository';
import { ImageRepository } from './repositories/image.repository';
import { OrderRepository } from './repositories/order.repository';
import { ProductRepository } from './repositories/product.repository';
import { RateLimitRepository } from './repositories/rateLimit.repository';
import { ReviewRepository } from './repositories/review.repository';
import { SessionRepository } from './repositories/session.repository';
import { ShopSettingsRepository } from './repositories/shopSettings.repository';
import { AdminDashboardService } from './services/adminDashboard.service';
import { AuditService } from './services/audit.service';
import { AuthService } from './services/auth.service';
import { BannerService } from './services/banner.service';
import { CategoryService } from './services/category.service';
import { CloudinaryService } from './services/cloudinary.service';
import { CouponService } from './services/coupon.service';
import { CustomerService } from './services/customer.service';
import { OrderService } from './services/order.service';
import { ProductService } from './services/product.service';
import { ReviewService } from './services/review.service';
import { SessionService } from './services/session.service';
import { ShopSettingsService } from './services/shopSettings.service';
import { RequestContext } from './types/api';
import { Env } from './types/env';
import { buildClearSessionCookieHeader, buildSessionCookieHeader } from './utils/cookies';
import { AppError, Errors } from './utils/errors';
import {
  buildCorsHeaders,
  buildSecurityHeaders,
  CachePolicy,
  jsonError,
  jsonSuccess,
} from './utils/response';
import { parseOptionalPagination } from './utils/url';
import { validateChangePasswordInput, validateLoginInput } from './validators/auth.validator';
import { validateBannerInput } from './validators/banner.validator';
import { validateCreateCategory } from './validators/category.validator';
import { validateApplyCouponInput, validateCouponInput } from './validators/coupon.validator';
import {
  validateConfirmImageInput,
  validateDeleteImageInput,
  validateSignImageInput,
} from './validators/image.validator';
import {
  validateCreateCustomRequestInput,
  validateCreateOrderInput,
  validateTrackOrderInput,
  validateUpdateCustomRequestInput,
  validateUpdateOrderStatusInput,
  validateVerifyPaymentInput,
} from './validators/order.validator';
import { validateCreateProduct } from './validators/product.validator';
import { validateCreateReviewInput, validateModerateReviewInput } from './validators/review.validator';
import { validateShopSettingsInput } from './validators/settings.validator';

function extractSingleSegmentId(path: string, prefix: string): string | null {
  if (!path.startsWith(prefix)) return null;
  const rest = decodeURIComponent(path.slice(prefix.length)).trim();
  if (!rest || rest.includes('/')) return null;
  return rest;
}

export async function handleRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const isPrivate =
    path.startsWith('/api/admin') ||
    path.startsWith('/api/auth') ||
    path.startsWith('/api/setup');
  const isPublicCacheableGet =
    request.method === 'GET' &&
    (path === '/api/public/shop' ||
      path === '/api/public/categories' ||
      path === '/api/public/products' ||
      path.startsWith('/api/public/products/') ||
      path === '/api/public/banners' ||
      path === '/api/public/reviews');

  const cachePolicy: CachePolicy = isPrivate
    ? 'private-no-store'
    : isPublicCacheableGet
    ? 'public-cache'
    : 'public-no-store';

  const corsHeaders = buildCorsHeaders(request, env);
  const securityHeaders = buildSecurityHeaders(cachePolicy);
  const baseHeaders = { ...securityHeaders, ...corsHeaders };

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: baseHeaders });
  }

  const clientIp =
    request.headers.get('CF-Connecting-IP') ??
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ??
    'unknown';

  const ctx: RequestContext = {
    request,
    env,
    url,
    params: {},
    clientIp,
  };

  const isProduction = env.ENVIRONMENT === 'production';

  // Repositories
  const adminRepo = new AdminRepository(env.DB);
  const sessionRepo = new SessionRepository(env.DB);
  const rateLimitRepo = new RateLimitRepository(env.DB);
  const categoryRepo = new CategoryRepository(env.DB);
  const productRepo = new ProductRepository(env.DB);
  const settingsRepo = new ShopSettingsRepository(env.DB);
  const orderRepo = new OrderRepository(env.DB);
  const bannerRepo = new BannerRepository(env.DB);
  const couponRepo = new CouponRepository(env.DB);
  const reviewRepo = new ReviewRepository(env.DB);
  const customerRepo = new CustomerRepository(env.DB);
  const imageRepo = new ImageRepository(env.DB);
  const auditRepo = new AuditRepository(env.DB);

  // Services & Middleware
  const authRateLimiter = new RateLimitMiddleware(rateLimitRepo);
  const trackRateLimiter = new RateLimitMiddleware(rateLimitRepo, {
    maxAttempts: 15,
    windowMs: 10 * 60 * 1000,
    lockoutMs: 10 * 60 * 1000,
  });
  const publicWriteRateLimiter = new RateLimitMiddleware(rateLimitRepo, {
    maxAttempts: 25,
    windowMs: 10 * 60 * 1000,
    lockoutMs: 10 * 60 * 1000,
  });
  const mediaValidationOptions = { cloudName: env.CLOUDINARY_CLOUD_NAME };
  const sessionService = new SessionService(sessionRepo, env);
  const authService = new AuthService(adminRepo, sessionService, authRateLimiter, env);
  const auditService = new AuditService(auditRepo);
  const categoryService = new CategoryService(categoryRepo, auditService);
  const productService = new ProductService(productRepo, categoryRepo, reviewRepo, auditService);
  const settingsService = new ShopSettingsService(settingsRepo, auditService);
  const dashboardService = new AdminDashboardService(productRepo, orderRepo, auditService);
  const couponService = new CouponService(couponRepo, auditService);
  const orderService = new OrderService(
    env.DB,
    orderRepo,
    productRepo,
    settingsRepo,
    couponService,
    auditService
  );
  const bannerService = new BannerService(bannerRepo, auditService);
  const reviewService = new ReviewService(reviewRepo, productRepo, auditService);
  const customerService = new CustomerService(customerRepo);
  const cloudinaryService = new CloudinaryService(imageRepo, auditService, env);

  try {
    // 1. One-time Infrastructure-Owner Admin Initialization
    if (path === '/api/setup/initialize-admin' && request.method === 'POST') {
      const body = await parseJsonBodyWithLimit<{ email?: unknown; password?: unknown }>(request);
      const setupSecret = request.headers.get('X-Setup-Secret');
      const created = await authService.initializeFirstAdmin({
        providedSetupSecret: setupSecret,
        email: body.email,
        password: body.password,
        clientIp,
      });
      return jsonSuccess(
        {
          admin: created,
          message: 'Shop Admin account initialized. Setup endpoint is now permanently locked.',
        },
        201,
        baseHeaders
      );
    }

    // 2. Authentication Endpoints
    if (path === '/api/auth/login' && request.method === 'POST') {
      validateAllowedOrigin(request, env);
      const body = await parseJsonBodyWithLimit(request);
      const { email, password } = validateLoginInput(body);
      const result = await authService.login({ email, password, clientIp });

      const cookieHeader = buildSessionCookieHeader(
        result.rawSessionToken,
        result.ttlSeconds,
        isProduction
      );

      return jsonSuccess(
        {
          admin: result.admin,
          csrfToken: result.csrfToken,
        },
        200,
        {
          ...baseHeaders,
          'Set-Cookie': cookieHeader,
        }
      );
    }

    if (path === '/api/auth/me' && request.method === 'GET') {
      await requireAuthentication(ctx, sessionService);
      const auth = ctx.auth!;
      const csrfToken = await sessionService.issueCsrfTokenForSession(
        auth.sessionId,
        auth.adminId
      );
      return jsonSuccess(
        {
          admin: {
            id: auth.adminId,
            email: auth.email,
            role: auth.role,
            lastLoginAt: auth.lastLoginAt,
          },
          csrfToken,
        },
        200,
        baseHeaders
      );
    }

    if (path === '/api/auth/logout' && request.method === 'POST') {
      await requireAuthentication(ctx, sessionService);
      await requireCsrfProtection(ctx, sessionService);
      await authService.logout(ctx.auth!.sessionId);
      return jsonSuccess(
        { loggedOut: true },
        200,
        {
          ...baseHeaders,
          'Set-Cookie': buildClearSessionCookieHeader(isProduction),
        }
      );
    }

    if (path === '/api/auth/change-password' && request.method === 'POST') {
      await requireAuthentication(ctx, sessionService);
      await requireCsrfProtection(ctx, sessionService);
      const body = await parseJsonBodyWithLimit(request);
      const { currentPassword, newPassword } = validateChangePasswordInput(body);

      const rotated = await authService.changePassword({
        adminId: ctx.auth!.adminId,
        currentPassword,
        newPassword,
      });

      const cookieHeader = buildSessionCookieHeader(
        rotated.rawSessionToken,
        rotated.ttlSeconds,
        isProduction
      );

      return jsonSuccess(
        {
          passwordUpdated: true,
          admin: rotated.admin,
          csrfToken: rotated.csrfToken,
        },
        200,
        {
          ...baseHeaders,
          'Set-Cookie': cookieHeader,
        }
      );
    }

    // 3. Public Storefront APIs
    if (path === '/api/public/shop' && request.method === 'GET') {
      const data = await settingsService.getPublicShopInfo();
      return jsonSuccess(data, 200, baseHeaders);
    }

    if (path === '/api/public/categories' && request.method === 'GET') {
      const categories = await categoryService.listPublic();
      return jsonSuccess({ categories }, 200, baseHeaders);
    }

    if (path === '/api/public/products' && request.method === 'GET') {
      const categorySlug = url.searchParams.get('category')?.trim() || undefined;
      const pagination = parseOptionalPagination(url, 12);
      const result = await productService.listPublicPaginated(categorySlug, pagination);
      return jsonSuccess(result, 200, baseHeaders);
    }

    if (path.startsWith('/api/public/products/') && request.method === 'GET') {
      const slug = extractSingleSegmentId(path, '/api/public/products/');
      if (!slug) {
        throw Errors.notFound('Product not found.');
      }
      const product = await productService.getPublicBySlug(slug);
      return jsonSuccess({ product }, 200, baseHeaders);
    }

    if (path === '/api/public/banners' && request.method === 'GET') {
      const banners = await bannerService.listPublicBanners();
      return jsonSuccess({ banners }, 200, baseHeaders);
    }

    if (path === '/api/public/reviews' && request.method === 'GET') {
      const productId = url.searchParams.get('productId')?.trim() || undefined;
      const reviews = await reviewService.listApprovedPublic(productId);
      return jsonSuccess({ reviews }, 200, baseHeaders);
    }

    if (path === '/api/public/reviews' && request.method === 'POST') {
      await publicWriteRateLimiter.consumeAttempt(`pub:review:${clientIp}`);
      const body = await parseJsonBodyWithLimit(request);
      const input = validateCreateReviewInput(body);
      const result = await reviewService.createPublic(input);
      return jsonSuccess(result, 201, baseHeaders);
    }

    if (path === '/api/public/coupons/validate' && request.method === 'POST') {
      await publicWriteRateLimiter.consumeAttempt(`pub:coupon:${clientIp}`);
      const body = await parseJsonBodyWithLimit(request);
      const input = validateApplyCouponInput(body);
      const result = await couponService.validateAndCalculateDiscount(
        input.code,
        input.subtotalPaisa
      );
      return jsonSuccess(result, 200, baseHeaders);
    }

    if (path === '/api/public/orders' && request.method === 'POST') {
      await publicWriteRateLimiter.consumeAttempt(`pub:order:${clientIp}`);
      const body = await parseJsonBodyWithLimit(request);
      const input = validateCreateOrderInput(body);
      const result = await orderService.createPublicOrder(input);
      return jsonSuccess(result, result.deduplicated ? 200 : 201, baseHeaders);
    }

    if (path === '/api/public/orders/track' && request.method === 'POST') {
      const trackRateKey = `track:${clientIp}`;
      await trackRateLimiter.assertAllowed(
        trackRateKey,
        'Too many order tracking attempts. Please try again in a few minutes.'
      );
      const body = await parseJsonBodyWithLimit(request);
      const input = validateTrackOrderInput(body);
      try {
        const tracked = await orderService.trackPublicOrder(input);
        await trackRateLimiter.clear(trackRateKey);
        return jsonSuccess(tracked, 200, baseHeaders);
      } catch (err) {
        await trackRateLimiter.recordFailure(trackRateKey);
        throw err;
      }
    }

    if (path === '/api/public/custom-requests' && request.method === 'POST') {
      await publicWriteRateLimiter.consumeAttempt(`pub:custom:${clientIp}`);
      const body = await parseJsonBodyWithLimit(request);
      const input = validateCreateCustomRequestInput(body);
      const result = await orderService.createPublicCustomRequest(input);
      return jsonSuccess(result, 201, baseHeaders);
    }

    // 4. Protected Shop Admin APIs
    if (path.startsWith('/api/admin/')) {
      await requireAuthentication(ctx, sessionService);
      await requireCsrfProtection(ctx, sessionService);
      const adminId = ctx.auth!.adminId;

      if (path === '/api/admin/dashboard' && request.method === 'GET') {
        requirePermission(ctx, 'admin:dashboard:read');
        const dateFrom = url.searchParams.get('dateFrom')?.trim() || undefined;
        const dateTo = url.searchParams.get('dateTo')?.trim() || undefined;
        const summary = await dashboardService.getSummary({ dateFrom, dateTo });
        return jsonSuccess(summary, 200, baseHeaders);
      }

      if (path === '/api/admin/audit-logs' && request.method === 'GET') {
        requirePermission(ctx, 'admin:audit:read');
        const logs = await auditService.listRecent(100);
        return jsonSuccess({ logs }, 200, baseHeaders);
      }

      if (path === '/api/admin/shop-settings' && request.method === 'GET') {
        requirePermission(ctx, 'admin:settings:read');
        const settings = await settingsService.getAdminSettings();
        return jsonSuccess({ settings }, 200, baseHeaders);
      }

      if (path === '/api/admin/shop-settings' && request.method === 'PUT') {
        requirePermission(ctx, 'admin:settings:write');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateShopSettingsInput(body, mediaValidationOptions);
        const settings = await settingsService.updateAdminSettings(input, adminId);
        return jsonSuccess({ settings }, 200, baseHeaders);
      }

      // Categories CRUD
      if (path === '/api/admin/categories' && request.method === 'GET') {
        requirePermission(ctx, 'admin:categories:read');
        const categories = await categoryService.listAdmin();
        return jsonSuccess({ categories }, 200, baseHeaders);
      }

      if (path === '/api/admin/categories' && request.method === 'POST') {
        requirePermission(ctx, 'admin:categories:write');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateCreateCategory(body, mediaValidationOptions);
        const category = await categoryService.create(input, adminId);
        return jsonSuccess({ category }, 201, baseHeaders);
      }

      const categoryId = extractSingleSegmentId(path, '/api/admin/categories/');
      if (categoryId && request.method === 'PUT') {
        requirePermission(ctx, 'admin:categories:write');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateCreateCategory(body, mediaValidationOptions);
        const category = await categoryService.update(categoryId, input, adminId);
        return jsonSuccess({ category }, 200, baseHeaders);
      }
      if (categoryId && request.method === 'DELETE') {
        requirePermission(ctx, 'admin:categories:write');
        const result = await categoryService.delete(categoryId, adminId);
        return jsonSuccess(result, 200, baseHeaders);
      }

      // Products CRUD
      if (path === '/api/admin/products' && request.method === 'GET') {
        requirePermission(ctx, 'admin:products:read');
        const pagination = parseOptionalPagination(url, 15);
        const result = await productService.listAdminPaginated(pagination);
        return jsonSuccess(result, 200, baseHeaders);
      }

      if (path === '/api/admin/products' && request.method === 'POST') {
        requirePermission(ctx, 'admin:products:write');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateCreateProduct(body, mediaValidationOptions);
        const product = await productService.create(input, adminId);
        return jsonSuccess({ product }, 201, baseHeaders);
      }

      const productId = extractSingleSegmentId(path, '/api/admin/products/');
      if (productId && request.method === 'PUT') {
        requirePermission(ctx, 'admin:products:write');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateCreateProduct(body, mediaValidationOptions);
        const product = await productService.update(productId, input, adminId);
        return jsonSuccess({ product }, 200, baseHeaders);
      }
      if (productId && request.method === 'DELETE') {
        requirePermission(ctx, 'admin:products:write');
        const result = await productService.delete(productId, adminId);
        return jsonSuccess(result, 200, baseHeaders);
      }

      // Orders & Manual Payment Verification
      if (path === '/api/admin/orders' && request.method === 'GET') {
        requirePermission(ctx, 'admin:orders:read');
        const search = url.searchParams.get('search')?.trim() || undefined;
        const status = url.searchParams.get('status')?.trim() || undefined;
        const date = url.searchParams.get('date')?.trim() || undefined;
        const pagination = parseOptionalPagination(url, 15);
        const result = await orderService.listOrdersPaginated({ search, status, date }, pagination);
        return jsonSuccess(result, 200, baseHeaders);
      }

      if (path.startsWith('/api/admin/orders/') && path.endsWith('/status') && (request.method === 'PUT' || request.method === 'PATCH')) {
        requirePermission(ctx, 'admin:orders:write');
        const orderId = extractSingleSegmentId(
          path.slice(0, -'/status'.length),
          '/api/admin/orders/'
        );
        if (!orderId) throw Errors.notFound('Order not found.');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateUpdateOrderStatusInput(body);
        const updated = await orderService.updateOrderStatus(orderId, input, adminId);
        return jsonSuccess(updated, 200, baseHeaders);
      }

      if (
        path.startsWith('/api/admin/orders/') &&
        path.endsWith('/payment') &&
        (request.method === 'PUT' || request.method === 'PATCH' || request.method === 'POST')
      ) {
        requirePermission(ctx, 'admin:payments:verify');
        const orderId = extractSingleSegmentId(
          path.slice(0, -'/payment'.length),
          '/api/admin/orders/'
        );
        if (!orderId) throw Errors.notFound('Order not found.');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateVerifyPaymentInput(body);
        const updated = await orderService.verifyOrderPayment(orderId, input, adminId);
        return jsonSuccess(updated, 200, baseHeaders);
      }

      const orderId = extractSingleSegmentId(path, '/api/admin/orders/');
      if (orderId && request.method === 'GET') {
        requirePermission(ctx, 'admin:orders:read');
        const details = await orderService.getAdminOrderDetails(orderId);
        return jsonSuccess(details, 200, baseHeaders);
      }

      // Customers Directory
      if (path === '/api/admin/customers' && request.method === 'GET') {
        requirePermission(ctx, 'admin:customers:read');
        const search = url.searchParams.get('search')?.trim() || undefined;
        const customers = await customerService.listDirectory(search);
        return jsonSuccess({ customers }, 200, baseHeaders);
      }

      // Custom Requests
      if (path === '/api/admin/custom-requests' && request.method === 'GET') {
        requirePermission(ctx, 'admin:custom_requests:read');
        const customRequests = await orderService.listCustomRequests();
        return jsonSuccess({ customRequests }, 200, baseHeaders);
      }

      const customReqId = extractSingleSegmentId(path, '/api/admin/custom-requests/');
      if (customReqId && (request.method === 'PUT' || request.method === 'PATCH')) {
        requirePermission(ctx, 'admin:custom_requests:write');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateUpdateCustomRequestInput(body);
        const customRequest = await orderService.updateCustomRequest(
          customReqId,
          input,
          adminId
        );
        return jsonSuccess({ customRequest }, 200, baseHeaders);
      }

      // Coupons CRUD
      if (path === '/api/admin/coupons' && request.method === 'GET') {
        requirePermission(ctx, 'admin:coupons:read');
        const coupons = await couponService.listAdmin();
        return jsonSuccess({ coupons }, 200, baseHeaders);
      }

      if (path === '/api/admin/coupons' && request.method === 'POST') {
        requirePermission(ctx, 'admin:coupons:write');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateCouponInput(body);
        const coupon = await couponService.create(input, adminId);
        return jsonSuccess({ coupon }, 201, baseHeaders);
      }

      const couponId = extractSingleSegmentId(path, '/api/admin/coupons/');
      if (couponId && request.method === 'PUT') {
        requirePermission(ctx, 'admin:coupons:write');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateCouponInput(body);
        const coupon = await couponService.update(couponId, input, adminId);
        return jsonSuccess({ coupon }, 200, baseHeaders);
      }
      if (couponId && request.method === 'DELETE') {
        requirePermission(ctx, 'admin:coupons:write');
        const result = await couponService.delete(couponId, adminId);
        return jsonSuccess(result, 200, baseHeaders);
      }

      // Reviews Moderation
      if (path === '/api/admin/reviews' && request.method === 'GET') {
        requirePermission(ctx, 'admin:reviews:read');
        const reviews = await reviewService.listAdmin();
        return jsonSuccess({ reviews }, 200, baseHeaders);
      }

      const reviewId = extractSingleSegmentId(path, '/api/admin/reviews/');
      if (reviewId && (request.method === 'PUT' || request.method === 'PATCH')) {
        requirePermission(ctx, 'admin:reviews:write');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateModerateReviewInput(body);
        const review = await reviewService.moderate(reviewId, input, adminId);
        return jsonSuccess({ review }, 200, baseHeaders);
      }

      // Banners CRUD
      if (path === '/api/admin/banners' && request.method === 'GET') {
        requirePermission(ctx, 'admin:banners:read');
        const banners = await bannerService.listAdmin();
        return jsonSuccess({ banners }, 200, baseHeaders);
      }

      if (path === '/api/admin/banners' && request.method === 'POST') {
        requirePermission(ctx, 'admin:banners:write');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateBannerInput(body, mediaValidationOptions);
        const banner = await bannerService.create(input, adminId);
        return jsonSuccess({ banner }, 201, baseHeaders);
      }

      const bannerId = extractSingleSegmentId(path, '/api/admin/banners/');
      if (bannerId && request.method === 'PUT') {
        requirePermission(ctx, 'admin:banners:write');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateBannerInput(body, mediaValidationOptions);
        const banner = await bannerService.update(bannerId, input, adminId);
        return jsonSuccess({ banner }, 200, baseHeaders);
      }
      if (bannerId && request.method === 'DELETE') {
        requirePermission(ctx, 'admin:banners:write');
        const result = await bannerService.delete(bannerId, adminId);
        return jsonSuccess(result, 200, baseHeaders);
      }

      // Cloudinary Signed Upload, Confirmation, Asset Library & Safe Delete
      if (path === '/api/admin/images' && request.method === 'GET') {
        requirePermission(ctx, 'admin:images:sign');
        const folder = url.searchParams.get('folder')?.trim() || undefined;
        const images = await cloudinaryService.listAssets(folder);
        return jsonSuccess({ images }, 200, baseHeaders);
      }

      if (path === '/api/admin/images/sign' && request.method === 'POST') {
        requirePermission(ctx, 'admin:images:sign');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateSignImageInput(body);
        const signed = await cloudinaryService.generateUploadSignature(input);
        return jsonSuccess(signed, 200, baseHeaders);
      }

      if (path === '/api/admin/images/confirm' && request.method === 'POST') {
        requirePermission(ctx, 'admin:images:sign');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateConfirmImageInput(body);
        const asset = await cloudinaryService.confirmUpload(input, adminId);
        return jsonSuccess({ asset }, 201, baseHeaders);
      }

      if (path === '/api/admin/images/delete' && request.method === 'POST') {
        requirePermission(ctx, 'admin:images:delete');
        const body = await parseJsonBodyWithLimit(request);
        const input = validateDeleteImageInput(body);
        const result = await cloudinaryService.deleteAsset(input, adminId);
        return jsonSuccess(result, 200, baseHeaders);
      }

      throw Errors.notFound('Admin endpoint not found.');
    }

    throw Errors.notFound('API endpoint not found.');
  } catch (err) {
    if (!(err instanceof AppError)) {
      const errorName = err instanceof Error ? err.name : 'UnknownError';
      console.error(
        JSON.stringify({
          level: 'error',
          event: 'UNHANDLED_REQUEST_ERROR',
          method: request.method,
          path,
          errorName,
        })
      );
    }
    return jsonError(err, baseHeaders);
  }
}
