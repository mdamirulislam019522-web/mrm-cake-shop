import { AdminRecord } from '../types/api';
import { D1Database } from '../types/env';

export class AdminRepository {
  constructor(private readonly db: D1Database) {}

  async countAdmins(): Promise<number> {
    const row = await this.db
      .prepare('SELECT COUNT(*) AS total FROM admins')
      .first<{ total: number }>();
    return Number(row?.total ?? 0);
  }

  async findByEmail(email: string): Promise<AdminRecord | null> {
    return this.db
      .prepare(
        `SELECT id, email, password_hash, password_salt, is_active, created_at, updated_at, last_login_at
         FROM admins
         WHERE email = ?1
         LIMIT 1`
      )
      .bind(email)
      .first<AdminRecord>();
  }

  async findById(id: string): Promise<AdminRecord | null> {
    return this.db
      .prepare(
        `SELECT id, email, password_hash, password_salt, is_active, created_at, updated_at, last_login_at
         FROM admins
         WHERE id = ?1
         LIMIT 1`
      )
      .bind(id)
      .first<AdminRecord>();
  }

  async createSingleAdmin(params: {
    id: string;
    email: string;
    passwordHash: string;
    passwordSalt: string;
  }): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO admins (id, singleton_key, email, password_hash, password_salt, is_active)
         VALUES (?1, 1, ?2, ?3, ?4, 1)`
      )
      .bind(params.id, params.email, params.passwordHash, params.passwordSalt)
      .run();
  }

  async updateLastLogin(adminId: string, nowIso: string): Promise<void> {
    await this.db
      .prepare(
        `UPDATE admins
         SET last_login_at = ?1, updated_at = ?1
         WHERE id = ?2`
      )
      .bind(nowIso, adminId)
      .run();
  }

  async updatePassword(params: {
    adminId: string;
    passwordHash: string;
    passwordSalt: string;
    nowIso: string;
  }): Promise<void> {
    await this.db
      .prepare(
        `UPDATE admins
         SET password_hash = ?1, password_salt = ?2, updated_at = ?3
         WHERE id = ?4`
      )
      .bind(params.passwordHash, params.passwordSalt, params.nowIso, params.adminId)
      .run();
  }
}
