import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient, PrivacyRequest, User } from "@/generated/prisma/client";
import {
  PRIVACY_REQUEST_AUDIT_ACTIONS,
  PRIVACY_REQUEST_DEFAULT_ASSIGNED_ROLE,
  PRIVACY_REQUEST_LIST_DEFAULT_LIMIT,
  PRIVACY_REQUEST_OPEN_STATES,
  type PrivacyRequestState,
} from "@/domain/constants/privacy";
import type {
  AwaitRequesterPrivacyRequestInput,
  CreateAdminPrivacyRequestInput,
  ListAdminPrivacyRequestsQuery,
  RejectPrivacyRequestInput,
  ResolvePrivacyRequestInput,
  StartPrivacyRequestInput,
  TriagePrivacyRequestInput,
  WithdrawMyPrivacyRequestInput,
} from "@/domain/schemas/privacy";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { isPlatformSuperAdmin, type DbClient } from "@/server/families/family-access";
import {
  forbiddenError,
  notFoundOrNoAccessError,
  privacyRequestOpenError,
  revisionConflictError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { decodeTimeIdCursor, encodeTimeIdCursor } from "@/server/http/time-id-cursor";
import {
  buildPrivacyRequestSubjectOpenKey,
  calculatePrivacyRequestSlaTarget,
  privacyActorRoleSummary,
  toPrivacyRequestView,
  type PrivacyRequestView,
} from "./privacy-requests";

/** Staff projection: includes the internal assignment but never openKey/SLA pause internals. */
export type PrivacyRequestStaffView = PrivacyRequestView & {
  assignedRole: string | null;
};

export type AdminPrivacyRequestListData = {
  requests: PrivacyRequestStaffView[];
  pageInfo: { nextCursor: string | null; hasMore: boolean };
};

type AdminTransitionContext = {
  db: PrismaClient;
  actor: User;
  requestId: string;
  auditRequestId: string;
  now?: Date;
};

type AdminTransitionSpec = {
  expectedRequestRevision: number;
  allowedFrom: readonly PrivacyRequestState[];
  toState: PrivacyRequestState;
  closed?: boolean;
  build: (row: PrivacyRequest, now: Date) => AdminTransitionBuild;
};

type AdminTransitionBuild = {
  data: Prisma.PrivacyRequestUpdateManyMutationInput;
  reason?: string | null;
  summaryExtra?: Record<string, unknown>;
};

export function toPrivacyRequestStaffView(row: PrivacyRequest): PrivacyRequestStaffView {
  return { ...toPrivacyRequestView(row), assignedRole: row.assignedRole };
}

/** Shifts the SLA target by the paused duration; never moves it earlier. */
export function calculateResumedSlaTarget(
  slaTargetAt: Date | null,
  pausedAt: Date,
  resumedAt: Date,
): Date | null {
  if (!slaTargetAt) return null;
  const pauseMs = Math.max(0, resumedAt.getTime() - pausedAt.getTime());
  return new Date(slaTargetAt.getTime() + pauseMs);
}

function normalizeOptionalText(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
}

function isP2002(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

/** Re-reads platform role/status before admin privacy request reads and writes. */
export async function requireFreshPrivacySuperAdmin(db: DbClient, actor: User): Promise<void> {
  const fresh = await db.user.findUnique({
    where: { id: actor.id },
    select: { status: true, platformRole: true },
  });
  if (!fresh || !isPlatformSuperAdmin({ status: fresh.status, platformRole: fresh.platformRole })) {
    throw forbiddenError();
  }
}

export async function createAdminPrivacyRequest(params: {
  db: PrismaClient;
  actor: User;
  input: CreateAdminPrivacyRequestInput;
  requestId: string;
  now?: Date;
}): Promise<PrivacyRequestStaffView> {
  const { db, actor, input, requestId } = params;
  const now = params.now ?? new Date();
  const targetRefs = input.targetRefs ?? [];
  const summary = normalizeOptionalText(input.summary);
  try {
    return await db.$transaction(async (tx) => {
      await requireFreshPrivacySuperAdmin(tx, actor);
      let subjectMemberId: string | null = null;
      let familyId: string | null = null;
      if (input.subjectMemberId) {
        const member = await tx.member.findUnique({
          where: { id: input.subjectMemberId },
          select: { id: true, familyId: true },
        });
        if (!member) throw notFoundOrNoAccessError();
        if (input.familyId && input.familyId !== member.familyId) {
          throw validationFailedError([{ field: "familyId", code: "MEMBER_FAMILY_MISMATCH" }]);
        }
        subjectMemberId = member.id;
        familyId = member.familyId;
      } else if (input.familyId) {
        const family = await tx.family.findUnique({
          where: { id: input.familyId },
          select: { id: true },
        });
        if (!family) throw notFoundOrNoAccessError();
        familyId = family.id;
      }
      const id = randomUUID();
      // Contact requests without a subject member have no verified subject identity to
      // deduplicate against, so the open key stays unique per request row.
      const openKey = subjectMemberId
        ? buildPrivacyRequestSubjectOpenKey({
            subjectKey: `member:${subjectMemberId}`,
            type: input.type,
            targetRefs,
          })
        : `contact:${id}`;
      const created = await tx.privacyRequest.create({
        data: {
          id,
          type: input.type,
          requesterKind: "contact",
          requesterUserId: null,
          subjectMemberId,
          familyId,
          submittedByUserId: actor.id,
          channel: input.channel,
          targetRefs: targetRefs as Prisma.InputJsonValue,
          summary,
          state: "received",
          slaTargetAt: calculatePrivacyRequestSlaTarget(now),
          openKey,
          requestRevision: 1,
          createdAt: now,
          updatedAt: now,
        },
      });
      await writeAuditEvent(tx, {
        action: PRIVACY_REQUEST_AUDIT_ACTIONS.created,
        actorUserId: actor.id,
        actorRoleSummary: privacyActorRoleSummary(actor),
        familyId: created.familyId,
        targetType: "privacy_request",
        targetId: created.id,
        outcome: "success",
        requestId,
        changeSummary: {
          type: created.type,
          requesterKind: created.requesterKind,
          channel: created.channel,
          state: "received",
          requestRevision: 1,
        },
      });
      return toPrivacyRequestStaffView(created);
    }, DB_TRANSACTION_OPTIONS);
  } catch (error) {
    if (isP2002(error)) throw privacyRequestOpenError();
    throw error;
  }
}

export async function listAdminPrivacyRequests(params: {
  db: PrismaClient;
  actor: User;
  query: ListAdminPrivacyRequestsQuery;
}): Promise<AdminPrivacyRequestListData> {
  const { db, actor, query } = params;
  await requireFreshPrivacySuperAdmin(db, actor);
  const limit = query.limit ?? PRIVACY_REQUEST_LIST_DEFAULT_LIMIT;
  const cursorScope = [
    "admin-privacy-requests",
    query.state ?? "*",
    query.type ?? "*",
    query.requesterKind ?? "*",
    query.familyId ?? "*",
    query.subjectMemberId ?? "*",
  ].join(":");
  const cursor = query.cursor ? decodeTimeIdCursor(cursorScope, query.cursor) : null;
  const rows = await db.privacyRequest.findMany({
    where: {
      ...(query.state ? { state: query.state } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.requesterKind ? { requesterKind: query.requesterKind } : {}),
      ...(query.familyId ? { familyId: query.familyId } : {}),
      ...(query.subjectMemberId ? { subjectMemberId: query.subjectMemberId } : {}),
      ...(cursor
        ? {
            OR: [
              { createdAt: { lt: cursor.createdAt } },
              { createdAt: cursor.createdAt, id: { lt: cursor.id } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];
  return {
    requests: page.map(toPrivacyRequestStaffView),
    pageInfo: {
      nextCursor:
        hasMore && last
          ? encodeTimeIdCursor(cursorScope, { createdAt: last.createdAt, id: last.id })
          : null,
      hasMore,
    },
  };
}

export async function getAdminPrivacyRequest(params: {
  db: PrismaClient;
  actor: User;
  requestId: string;
}): Promise<PrivacyRequestStaffView> {
  const { db, actor, requestId } = params;
  await requireFreshPrivacySuperAdmin(db, actor);
  if (!isUuid(requestId)) throw notFoundOrNoAccessError();
  const row = await db.privacyRequest.findUnique({ where: { id: requestId } });
  if (!row) throw notFoundOrNoAccessError();
  return toPrivacyRequestStaffView(row);
}

async function applyAdminPrivacyTransition(
  context: AdminTransitionContext,
  spec: AdminTransitionSpec,
): Promise<PrivacyRequestStaffView> {
  const now = context.now ?? new Date();
  if (!isUuid(context.requestId)) throw notFoundOrNoAccessError();
  return context.db.$transaction(async (tx) => {
    await requireFreshPrivacySuperAdmin(tx, context.actor);
    const row = await tx.privacyRequest.findUnique({ where: { id: context.requestId } });
    if (!row) throw notFoundOrNoAccessError();
    if (row.requestRevision !== spec.expectedRequestRevision) throw revisionConflictError();
    if (!spec.allowedFrom.includes(row.state as PrivacyRequestState)) {
      throw stateConflictError("ไม่สามารถเปลี่ยนสถานะคำขอจากสถานะปัจจุบันได้");
    }
    const computed = spec.build(row, now);
    const closed = spec.closed ?? false;
    const updatedCount = await tx.privacyRequest.updateMany({
      where: {
        id: row.id,
        state: row.state,
        requestRevision: spec.expectedRequestRevision,
      },
      data: {
        ...computed.data,
        state: spec.toState,
        ...(closed ? { openKey: null } : {}),
        requestRevision: { increment: 1 },
        updatedAt: now,
      },
    });
    if (updatedCount.count !== 1) {
      throw stateConflictError("สถานะคำขอเปลี่ยนไปแล้ว กรุณาลองใหม่อีกครั้ง");
    }
    const updated = await tx.privacyRequest.findUniqueOrThrow({ where: { id: row.id } });
    await writeAuditEvent(tx, {
      action: PRIVACY_REQUEST_AUDIT_ACTIONS.transition,
      actorUserId: context.actor.id,
      actorRoleSummary: privacyActorRoleSummary(context.actor),
      familyId: updated.familyId,
      targetType: "privacy_request",
      targetId: updated.id,
      outcome: "success",
      reason: computed.reason ?? null,
      requestId: context.auditRequestId,
      changeSummary: {
        fromState: row.state,
        toState: spec.toState,
        requestRevisionBefore: row.requestRevision,
        requestRevisionAfter: updated.requestRevision,
        ...(computed.summaryExtra ?? {}),
      },
    });
    return toPrivacyRequestStaffView(updated);
  }, DB_TRANSACTION_OPTIONS);
}

export async function triageAdminPrivacyRequest(
  params: AdminTransitionContext & { input: TriagePrivacyRequestInput },
): Promise<PrivacyRequestStaffView> {
  return applyAdminPrivacyTransition(params, {
    expectedRequestRevision: params.input.expectedRequestRevision,
    allowedFrom: ["received"],
    toState: "triage",
    build: (row, now) => ({
      data: {
        assignedRole: PRIVACY_REQUEST_DEFAULT_ASSIGNED_ROLE,
        firstResponseAt: row.firstResponseAt ?? now,
      },
      summaryExtra: { assignedRole: PRIVACY_REQUEST_DEFAULT_ASSIGNED_ROLE },
    }),
  });
}

export async function awaitRequesterAdminPrivacyRequest(
  params: AdminTransitionContext & { input: AwaitRequesterPrivacyRequestInput },
): Promise<PrivacyRequestStaffView> {
  const reason = params.input.reason.trim();
  if (reason.length === 0) {
    throw validationFailedError([{ field: "reason", code: "REQUIRED" }]);
  }
  return applyAdminPrivacyTransition(params, {
    expectedRequestRevision: params.input.expectedRequestRevision,
    allowedFrom: ["triage"],
    toState: "awaiting_requester",
    build: (row, now) => {
      if (row.slaPauseUsed || row.slaPausedAt) {
        throw stateConflictError("คำขอนี้ใช้การหยุดนับ SLA ไปแล้ว");
      }
      return {
        data: {
          slaPausedAt: now,
          slaPauseUsed: true,
          firstResponseAt: row.firstResponseAt ?? now,
        },
        reason,
        summaryExtra: { slaPausedAt: now.toISOString() },
      };
    },
  });
}

export async function startAdminPrivacyRequest(
  params: AdminTransitionContext & { input: StartPrivacyRequestInput },
): Promise<PrivacyRequestStaffView> {
  return applyAdminPrivacyTransition(params, {
    expectedRequestRevision: params.input.expectedRequestRevision,
    allowedFrom: ["triage", "awaiting_requester"],
    toState: "in_progress",
    build: (row, now) => {
      if (row.state === "awaiting_requester" && row.slaPausedAt) {
        const resumedTarget = calculateResumedSlaTarget(row.slaTargetAt, row.slaPausedAt, now);
        return {
          data: {
            slaPausedAt: null,
            ...(resumedTarget ? { slaTargetAt: resumedTarget } : {}),
          },
          summaryExtra: resumedTarget ? { slaTargetAt: resumedTarget.toISOString() } : {},
        };
      }
      return {
        data: { firstResponseAt: row.firstResponseAt ?? now },
      };
    },
  });
}

export async function resolveAdminPrivacyRequest(
  params: AdminTransitionContext & { input: ResolvePrivacyRequestInput },
): Promise<PrivacyRequestStaffView> {
  const outcomeCode = params.input.outcomeCode.trim();
  if (outcomeCode.length === 0) {
    throw validationFailedError([{ field: "outcomeCode", code: "REQUIRED" }]);
  }
  const outcomeSummary = normalizeOptionalText(params.input.outcomeSummary);
  return applyAdminPrivacyTransition(params, {
    expectedRequestRevision: params.input.expectedRequestRevision,
    allowedFrom: ["in_progress"],
    toState: "resolved",
    closed: true,
    build: (_row, now) => ({
      data: {
        resolvedAt: now,
        outcomeCode,
        outcomeSummary,
      },
      summaryExtra: { outcomeCode },
    }),
  });
}

export async function rejectAdminPrivacyRequest(
  params: AdminTransitionContext & { input: RejectPrivacyRequestInput },
): Promise<PrivacyRequestStaffView> {
  const outcomeCode = normalizeOptionalText(params.input.outcomeCode);
  const outcomeSummary = normalizeOptionalText(params.input.outcomeSummary);
  if (!outcomeCode && !outcomeSummary) {
    throw validationFailedError([{ field: "outcomeCode", code: "REQUIRED" }]);
  }
  return applyAdminPrivacyTransition(params, {
    expectedRequestRevision: params.input.expectedRequestRevision,
    allowedFrom: ["triage", "awaiting_requester", "in_progress"],
    toState: "rejected",
    closed: true,
    build: () => ({
      data: {
        outcomeCode,
        outcomeSummary,
      },
      reason: normalizeOptionalText(params.input.reason),
      summaryExtra: { outcomeCode },
    }),
  });
}

export async function withdrawAdminPrivacyRequest(
  params: AdminTransitionContext & { input: WithdrawMyPrivacyRequestInput },
): Promise<PrivacyRequestStaffView> {
  return applyAdminPrivacyTransition(params, {
    expectedRequestRevision: params.input.expectedRequestRevision,
    allowedFrom: PRIVACY_REQUEST_OPEN_STATES,
    toState: "withdrawn",
    closed: true,
    build: (row) => {
      if (row.requesterKind === "user") throw forbiddenError();
      return { data: {} };
    },
  });
}
