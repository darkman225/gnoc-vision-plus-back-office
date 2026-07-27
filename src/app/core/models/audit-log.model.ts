import { AuditEventType, AuditResult } from './enums';

/**
 * Mirrors backend `AuditLog` entity — contract §4. Append-only: never
 * update/delete exposed by the API, and this app must never render any
 * edit/delete affordance for these rows.
 */
export interface AuditLog {
  id: string;
  eventType: AuditEventType;
  userId: string | null;
  ip: string;
  result: AuditResult;
  metadata: AdminChangeDiff | Record<string, unknown> | null;
  createdAt: string;
}

/** `metadata` shape for ADMIN_CHANGE rows — before/after diff. */
export interface AdminChangeDiff {
  entity: string;
  entityId: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
}

export interface AuditLogFilter {
  userId?: string;
  eventType?: AuditEventType;
  service?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}
