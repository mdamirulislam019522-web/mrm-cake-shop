import { AuditRepository } from '../repositories/audit.repository';

export class AuditService {
  constructor(private readonly auditRepo: AuditRepository) {}

  async log(params: {
    adminId: string | null;
    actionType: string;
    resourceType: string;
    resourceId: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    await this.auditRepo.log(params);
  }

  async listRecent(limit = 50) {
    const rows = await this.auditRepo.listRecent(limit);
    return rows.map((row) => {
      let metadata: Record<string, unknown> = {};
      try {
        metadata = JSON.parse(row.metadata_json) as Record<string, unknown>;
      } catch {
        metadata = {};
      }
      return {
        id: row.id,
        adminId: row.admin_id,
        actionType: row.action_type,
        resourceType: row.resource_type,
        resourceId: row.resource_id,
        metadata,
        createdAt: row.created_at,
      };
    });
  }
}
