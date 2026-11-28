import { D1Database } from '../types/env';

export interface RateLimitRecord {
  rate_key: string;
  attempt_count: number;
  window_started_at: number;
  locked_until: number | null;
}

export class RateLimitRepository {
  constructor(private readonly db: D1Database) {}

  async get(rateKey: string): Promise<RateLimitRecord | null> {
    return this.db
      .prepare(
        'SELECT rate_key, attempt_count, window_started_at, locked_until FROM auth_rate_limits WHERE rate_key = ?1 LIMIT 1'
      )
      .bind(rateKey)
      .first<RateLimitRecord>();
  }

  async upsert(record: RateLimitRecord): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO auth_rate_limits (rate_key, attempt_count, window_started_at, locked_until)
         VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT(rate_key) DO UPDATE SET
           attempt_count = excluded.attempt_count,
           window_started_at = excluded.window_started_at,
           locked_until = excluded.locked_until`
      )
      .bind(
        record.rate_key,
        record.attempt_count,
        record.window_started_at,
        record.locked_until
      )
      .run();
  }

  async reset(rateKey: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM auth_rate_limits WHERE rate_key = ?1')
      .bind(rateKey)
      .run();
  }
}
