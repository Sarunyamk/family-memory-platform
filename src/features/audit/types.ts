export type AuditOutcome = "success" | "denied" | "failed";

export type AuditEventView = {
  auditEventId: string;
  occurredAt: string;
  action: string;
  actorUserId: string | null;
  actorRoleSummary: string | null;
  familyId: string | null;
  groupId: string | null;
  targetType: string;
  targetId: string;
  outcome: AuditOutcome;
  reason: string | null;
  requestId: string;
  changeSummary: unknown;
};

export type AuditPageInfo = {
  nextCursor: string | null;
  hasMore: boolean;
};

export type FamilyAuditData = {
  events: AuditEventView[];
  pageInfo: AuditPageInfo;
};

export type AuditQueryParams = {
  action?: string;
  familyId?: string;
  from?: string;
  to?: string;
  cursor?: string;
  limit?: number;
};

export type AuditFilterValues = {
  action: string;
  familyId: string;
  from: string;
  to: string;
};
