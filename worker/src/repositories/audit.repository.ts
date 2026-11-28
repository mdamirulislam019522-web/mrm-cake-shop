import { D1Database } from '../types/env';

export interface AuditLogRow {
  id: string;
  admin_id: string | null;
  action_type: string;
  resource_type: string;
  resource_id: string;
  metadata_json: string;
  created_at: string;
}

export class AuditRepository {
  constructor(private readonly db: D1Database) {}

  async log(params: {
    adminId: string | null;
    actionType: string;
    resourceType: string;
    resourceId: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    const id = crypto.randomUUID();
    const metadataJson = JSON.stringify(params.metadata ?? {});
    await this.db
      .prepare(
        `INSERT INTO admin_audit_logs (id, admin_id, action_type, resource_type, resource_id, metadata_json)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)`
      )
      .bind(
        id,
        params.adminId,
        params.actionType,
        params.resourceType,
        params.resourceId,
        metadataJson
      )
      .run();
  }

  async listRecent(limit = 50): Promise<AuditLogRow[]> {
    const res = await this.db
      .prepare(
        `SELECT id, admin_id, action_type, resource_type, resource_id, metadata_json, created_at
         FROM admin_audit_logs
         ORDER BY created_at DESC
         LIMIT ?1`
      )
      .bind(limit)
      .all<AuditLogRow>();
    return res.results;
  }
}
