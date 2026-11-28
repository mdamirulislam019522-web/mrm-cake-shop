import { SessionRecord } from '../types/api';
import { D1Database } from '../types/env';

export interface SessionWithAdminRow {
  session_id: string;
  admin_id: string;
  token_hash: string;
  csrf_token_hash: string;
  expires_at: string;
  last_activity_at: string;
  admin_email: string;
  admin_is_active: number;
  admin_last_login_at: string | null;
}

export class SessionRepository {
  constructor(private readonly db: D1Database) {}

  async create(params: {
    id: string;
    adminId: string;
    tokenHash: string;
    csrfTokenHash: string;
    expiresAt: string;
    nowIso: string;
  }): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO sessions (id, admin_id, token_hash, csrf_token_hash, expires_at, created_at, last_activity_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6)`
      )
      .bind(
        params.id,
        params.adminId,
        params.tokenHash,
        params.csrfTokenHash,
        params.expiresAt,
        params.nowIso
      )
      .run();
  }

  async findActiveByTokenHash(tokenHash: string): Promise<SessionWithAdminRow | null> {
    return this.db
      .prepare(
        `SELECT
           s.id AS session_id,
           s.admin_id,
           s.token_hash,
           s.csrf_token_hash,
           s.expires_at,
           s.last_activity_at,
           a.email AS admin_email,
           a.is_active AS admin_is_active,
           a.last_login_at AS admin_last_login_at
         FROM sessions s
         INNER JOIN admins a ON a.id = s.admin_id
         WHERE s.token_hash = ?1
         LIMIT 1`
      )
      .bind(tokenHash)
      .first<SessionWithAdminRow>();
  }

  async touchActivity(sessionId: string, nowIso: string): Promise<void> {
    await this.db
      .prepare('UPDATE sessions SET last_activity_at = ?1 WHERE id = ?2')
      .bind(nowIso, sessionId)
      .run();
  }

  async deleteById(sessionId: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM sessions WHERE id = ?1')
      .bind(sessionId)
      .run();
  }

  async deleteAllForAdmin(adminId: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM sessions WHERE admin_id = ?1')
      .bind(adminId)
      .run();
  }

  async deleteExpired(nowIso: string): Promise<void> {
    await this.db
      .prepare('DELETE FROM sessions WHERE expires_at <= ?1')
      .bind(nowIso)
      .run();
  }

  async listByAdmin(adminId: string): Promise<SessionRecord[]> {
    const res = await this.db
      .prepare('SELECT * FROM sessions WHERE admin_id = ?1')
      .bind(adminId)
      .all<SessionRecord>();
    return res.results;
  }
}
