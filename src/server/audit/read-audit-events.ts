import type { PrismaClient } from "@/generated/prisma/client";
import { decodeTimeIdCursor, encodeTimeIdCursor } from "@/server/http/time-id-cursor";
import { redactAuditChangeSummary } from "./redact-audit-summary";

export type AuditReadScope = { kind: "family"; familyId: string } | { kind: "platform" };

export type AuditReadQuery = {
  action?: string;
  from?: string;
  to?: string;
  familyId?: string;
  cursor?: string;
  limit?: number;
};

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
  outcome: "success" | "denied" | "failed";
  reason: string | null;
  requestId: string;
  changeSummary: unknown;
};

export async function readAuditEvents(params: {
  db: PrismaClient;
  scope: AuditReadScope;
  query: AuditReadQuery;
}): Promise<{
  events: AuditEventView[];
  pageInfo: { nextCursor: string | null; hasMore: boolean };
}> {
  const { db, scope, query } = params;
  const limit = query.limit ?? 20;
  const scopedFamilyId = scope.kind === "family" ? scope.familyId : (query.familyId ?? null);
  const cursorScope = [
    "audit",
    scope.kind,
    scopedFamilyId ?? "*",
    query.action ?? "*",
    query.from ?? "*",
    query.to ?? "*",
  ].join(":");
  const cursor = query.cursor ? decodeTimeIdCursor(cursorScope, query.cursor) : null;

  const rows = await db.auditEvent.findMany({
    where: {
      ...(scope.kind === "family" ? { familyId: scope.familyId } : {}),
      ...(scope.kind === "platform" && scopedFamilyId ? { familyId: scopedFamilyId } : {}),
      ...(query.action ? { action: query.action } : {}),
      ...(query.from || query.to
        ? {
            occurredAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
      ...(cursor
        ? {
            OR: [
              { occurredAt: { lt: cursor.createdAt } },
              { occurredAt: cursor.createdAt, id: { lt: cursor.id } },
            ],
          }
        : {}),
    },
    orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];

  return {
    events: page.map((row) => ({
      auditEventId: row.id,
      occurredAt: row.occurredAt.toISOString(),
      action: row.action,
      actorUserId: row.actorUserId,
      actorRoleSummary: row.actorRoleSummary,
      familyId: row.familyId,
      groupId: row.groupId,
      targetType: row.targetType,
      targetId: row.targetId,
      outcome: row.outcome,
      reason: row.reason,
      requestId: row.requestId,
      changeSummary:
        row.changeSummary === null ? null : redactAuditChangeSummary(row.changeSummary),
    })),
    pageInfo: {
      nextCursor:
        hasMore && last
          ? encodeTimeIdCursor(cursorScope, {
              createdAt: last.occurredAt,
              id: last.id,
            })
          : null,
      hasMore,
    },
  };
}
