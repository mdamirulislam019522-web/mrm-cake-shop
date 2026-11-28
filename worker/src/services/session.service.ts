import { SessionRepository, SessionWithAdminRow } from '../repositories/session.repository';
import { Env } from '../types/env';
import { generateRandomToken, hmacSha256Hex } from '../utils/crypto';
import { Errors } from '../utils/errors';

export interface CreatedSession {
  sessionId: string;
  rawSessionToken: string;
  rawCsrfToken: string;
  ttlSeconds: number;
  expiresAtIso: string;
}

export class SessionService {
  constructor(
    private readonly sessionRepo: SessionRepository,
    private readonly env: Env
  ) {}

  private getSigningSecret(): string {
    const secret = this.env.SESSION_SIGNING_SECRET?.trim();
    if (!secret || secret.length < 32) {
      throw Errors.misconfigured('Session signing configuration is missing.');
    }
    return secret;
  }

  private getTtlSeconds(): number {
    const parsed = Number(this.env.SESSION_TTL_SECONDS ?? 28800);
    if (!Number.isFinite(parsed) || parsed < 300 || parsed > 86400) {
      return 28800; // 8 hours default
    }
    return Math.floor(parsed);
  }

  async createSession(adminId: string): Promise<CreatedSession> {
    const secret = this.getSigningSecret();
    const ttlSeconds = this.getTtlSeconds();
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const expiresAtIso = new Date(nowMs + ttlSeconds * 1000).toISOString();

    const sessionId = crypto.randomUUID();
    const rawSessionToken = generateRandomToken(32);
    const rawCsrfToken = generateRandomToken(32);

    const tokenHash = await hmacSha256Hex(secret, rawSessionToken);
    const csrfTokenHash = await hmacSha256Hex(secret, rawCsrfToken);

    await this.sessionRepo.deleteExpired(nowIso);
    await this.sessionRepo.create({
      id: sessionId,
      adminId,
      tokenHash,
      csrfTokenHash,
      expiresAt: expiresAtIso,
      nowIso,
    });

    return {
      sessionId,
      rawSessionToken,
      rawCsrfToken,
      ttlSeconds,
      expiresAtIso,
    };
  }

  async validateSessionToken(rawSessionToken: string): Promise<SessionWithAdminRow | null> {
    const secret = this.getSigningSecret();
    const tokenHash = await hmacSha256Hex(secret, rawSessionToken);
    const row = await this.sessionRepo.findActiveByTokenHash(tokenHash);
    if (!row) return null;

    const nowMs = Date.now();
    const expiresMs = Date.parse(row.expires_at);
    if (!Number.isFinite(expiresMs) || expiresMs <= nowMs) {
      await this.sessionRepo.deleteById(row.session_id);
      return null;
    }

    if (row.admin_is_active !== 1) {
      await this.sessionRepo.deleteAllForAdmin(row.admin_id);
      return null;
    }

    await this.sessionRepo.touchActivity(row.session_id, new Date(nowMs).toISOString());
    return row;
  }

  async issueCsrfTokenForSession(sessionId: string, adminId: string): Promise<string> {
    // Rotate CSRF secret bound to current session or verify via fresh token on /me?
    // Wait: to keep /api/auth/me idempotent across browser tabs without breaking an existing tab,
    // we derive a deterministic per-session CSRF token from (secret, sessionId, csrfSeed) OR
    // return a freshly generated token only when creating session and derive per-session token cleanly:
    const secret = this.getSigningSecret();
    return hmacSha256Hex(secret, `csrf:${adminId}:${sessionId}`);
  }

  async hashCsrfToken(rawCsrfToken: string): Promise<string> {
    const secret = this.getSigningSecret();
    return hmacSha256Hex(secret, rawCsrfToken);
  }

  async revokeSession(sessionId: string): Promise<void> {
    await this.sessionRepo.deleteById(sessionId);
  }

  async revokeAllAdminSessions(adminId: string): Promise<void> {
    await this.sessionRepo.deleteAllForAdmin(adminId);
  }
}
