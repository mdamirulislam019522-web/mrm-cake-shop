import { RateLimitMiddleware } from '../middleware/rateLimit';
import { AdminRepository } from '../repositories/admin.repository';
import { Env } from '../types/env';
import {
  constantTimeEqualStrings,
  hashPassword,
  verifyPassword,
} from '../utils/crypto';
import { Errors } from '../utils/errors';
import { validateEmail, validateStrongPassword } from '../validators/auth.validator';
import { SessionService } from './session.service';

// Non-credential dummy hash used solely to equalize PBKDF2 work when an unknown email is supplied.
const TIMING_EQUALIZATION_DUMMY_HASH =
  'v1$pbkdf2-sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

export interface LoginResult {
  admin: {
    id: string;
    email: string;
    role: 'SHOP_ADMIN';
    lastLoginAt: string | null;
  };
  csrfToken: string;
  rawSessionToken: string;
  ttlSeconds: number;
}

export class AuthService {
  constructor(
    private readonly adminRepo: AdminRepository,
    private readonly sessionService: SessionService,
    private readonly rateLimiter: RateLimitMiddleware,
    private readonly env: Env
  ) {}

  async initializeFirstAdmin(params: {
    providedSetupSecret: string | null;
    email: unknown;
    password: unknown;
    clientIp?: string;
  }): Promise<{ id: string; email: string }> {
    const setupRateKey = `setup:ip:${params.clientIp ?? 'unknown'}`;
    await this.rateLimiter.assertAllowed(
      setupRateKey,
      'Too many failed setup authorization attempts. Please try again later.'
    );

    const expectedSecret = this.env.ADMIN_SETUP_SECRET?.trim();
    if (!expectedSecret || expectedSecret.length < 24) {
      throw Errors.misconfigured('Initial admin setup is not configured on this worker.');
    }

    if (
      !params.providedSetupSecret ||
      !constantTimeEqualStrings(params.providedSetupSecret, expectedSecret)
    ) {
      await this.rateLimiter.recordFailure(setupRateKey);
      throw Errors.forbidden('Invalid setup authorization.', 'INVALID_SETUP_SECRET');
    }

    await this.rateLimiter.clear(setupRateKey);

    const existingCount = await this.adminRepo.countAdmins();
    if (existingCount > 0) {
      throw Errors.forbidden(
        'Shop Admin has already been initialized. Setup endpoint is permanently locked.',
        'SETUP_ALREADY_COMPLETED'
      );
    }

    const normalizedEmail = validateEmail(params.email);
    const validPassword = validateStrongPassword(params.password);
    const { versionedHash, salt } = await hashPassword(validPassword);
    const adminId = crypto.randomUUID();

    await this.adminRepo.createSingleAdmin({
      id: adminId,
      email: normalizedEmail,
      passwordHash: versionedHash,
      passwordSalt: salt,
    });

    return { id: adminId, email: normalizedEmail };
  }

  async login(params: {
    email: string;
    password: string;
    clientIp: string;
  }): Promise<LoginResult> {
    const ipKey = `login:ip:${params.clientIp}`;
    const emailKey = `login:email:${params.email}`;

    await this.rateLimiter.assertAllowed(ipKey);
    await this.rateLimiter.assertAllowed(emailKey);

    const admin = await this.adminRepo.findByEmail(params.email);
    if (!admin) {
      await verifyPassword(params.password, TIMING_EQUALIZATION_DUMMY_HASH);
      await this.rateLimiter.recordFailure(ipKey);
      await this.rateLimiter.recordFailure(emailKey);
      throw Errors.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const passwordMatches = await verifyPassword(params.password, admin.password_hash);
    if (!passwordMatches || admin.is_active !== 1) {
      await this.rateLimiter.recordFailure(ipKey);
      await this.rateLimiter.recordFailure(emailKey);
      throw Errors.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    await this.rateLimiter.clear(ipKey);
    await this.rateLimiter.clear(emailKey);

    const nowIso = new Date().toISOString();
    await this.adminRepo.updateLastLogin(admin.id, nowIso);

    const created = await this.sessionService.createSession(admin.id);
    // Derive consistent session-bound CSRF token so /auth/me and state-changing requests share it safely
    const csrfToken = await this.sessionService.issueCsrfTokenForSession(
      created.sessionId,
      admin.id
    );
    const csrfHash = await this.sessionService.hashCsrfToken(csrfToken);

    // Update session record with hashed CSRF token derived for this session
    await this.env.DB
      .prepare('UPDATE sessions SET csrf_token_hash = ?1 WHERE id = ?2')
      .bind(csrfHash, created.sessionId)
      .run();

    return {
      admin: {
        id: admin.id,
        email: admin.email,
        role: 'SHOP_ADMIN',
        lastLoginAt: nowIso,
      },
      csrfToken,
      rawSessionToken: created.rawSessionToken,
      ttlSeconds: created.ttlSeconds,
    };
  }

  async logout(sessionId: string): Promise<void> {
    await this.sessionService.revokeSession(sessionId);
  }

  async changePassword(params: {
    adminId: string;
    currentPassword: string;
    newPassword: string;
  }): Promise<LoginResult> {
    const pwdRateKey = `pwd:${params.adminId}`;
    await this.rateLimiter.assertAllowed(
      pwdRateKey,
      'Too many failed password verification attempts. Please try again later.'
    );

    const admin = await this.adminRepo.findById(params.adminId);
    if (!admin || admin.is_active !== 1) {
      throw Errors.unauthorized('Authentication required.');
    }

    const matches = await verifyPassword(params.currentPassword, admin.password_hash);
    if (!matches) {
      await this.rateLimiter.recordFailure(pwdRateKey);
      throw Errors.unauthorized('Current password is incorrect.', 'INVALID_PASSWORD');
    }

    await this.rateLimiter.clear(pwdRateKey);

    const { versionedHash, salt } = await hashPassword(params.newPassword);
    const nowIso = new Date().toISOString();

    await this.adminRepo.updatePassword({
      adminId: admin.id,
      passwordHash: versionedHash,
      passwordSalt: salt,
      nowIso,
    });

    // Revoke ALL existing sessions so compromised or stale sessions cannot continue
    await this.sessionService.revokeAllAdminSessions(admin.id);

    // Issue a fresh rotated session for the active admin
    const created = await this.sessionService.createSession(admin.id);
    const csrfToken = await this.sessionService.issueCsrfTokenForSession(
      created.sessionId,
      admin.id
    );
    const csrfHash = await this.sessionService.hashCsrfToken(csrfToken);

    await this.env.DB
      .prepare('UPDATE sessions SET csrf_token_hash = ?1 WHERE id = ?2')
      .bind(csrfHash, created.sessionId)
      .run();

    return {
      admin: {
        id: admin.id,
        email: admin.email,
        role: 'SHOP_ADMIN',
        lastLoginAt: admin.last_login_at,
      },
      csrfToken,
      rawSessionToken: created.rawSessionToken,
      ttlSeconds: created.ttlSeconds,
    };
  }
}
