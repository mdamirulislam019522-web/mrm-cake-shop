import { RateLimitRepository } from '../repositories/rateLimit.repository';
import { Errors } from '../utils/errors';

export interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
  lockoutMs: number;
}

const DEFAULT_CONFIG: RateLimitConfig = {
  maxAttempts: 5,
  windowMs: 15 * 60 * 1000, // 15 minutes
  lockoutMs: 15 * 60 * 1000, // 15 minutes lockout
};

export class RateLimitMiddleware {
  constructor(
    private readonly repo: RateLimitRepository,
    private readonly config: RateLimitConfig = DEFAULT_CONFIG
  ) {}

  async assertAllowed(
    rateKey: string,
    message = 'Too many failed login attempts. Please try again later.'
  ): Promise<void> {
    const now = Date.now();
    const record = await this.repo.get(rateKey);
    if (!record) return;

    if (record.locked_until && record.locked_until > now) {
      throw Errors.rateLimited(message);
    }
  }

  async consumeAttempt(
    rateKey: string,
    message = 'Too many requests. Please wait a few minutes and try again.'
  ): Promise<void> {
    await this.assertAllowed(rateKey, message);
    await this.recordFailure(rateKey);
  }

  async recordFailure(rateKey: string): Promise<void> {
    const now = Date.now();
    const record = await this.repo.get(rateKey);

    if (!record || now - record.window_started_at > this.config.windowMs) {
      await this.repo.upsert({
        rate_key: rateKey,
        attempt_count: 1,
        window_started_at: now,
        locked_until: null,
      });
      return;
    }

    const nextCount = record.attempt_count + 1;
    const lockedUntil =
      nextCount >= this.config.maxAttempts ? now + this.config.lockoutMs : null;

    await this.repo.upsert({
      rate_key: rateKey,
      attempt_count: nextCount,
      window_started_at: record.window_started_at,
      locked_until: lockedUntil,
    });
  }

  async clear(rateKey: string): Promise<void> {
    await this.repo.reset(rateKey);
  }
}
