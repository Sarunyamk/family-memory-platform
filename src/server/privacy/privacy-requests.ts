import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient, PrivacyRequest, User } from "@/generated/prisma/client";
import {
  PRIVACY_REQUEST_AUDIT_ACTIONS,
  PRIVACY_REQUEST_OPEN_STATES,
  PRIVACY_REQUEST_SLA_HOURS,
  type PrivacyRequestChannel,
  type PrivacyRequestRequesterKind,
  type PrivacyRequestState,
  type PrivacyRequestType,
} from "@/domain/constants/privacy";
import type {
  CreateMyPrivacyRequestInput,
  WithdrawMyPrivacyRequestInput,
} from "@/domain/schemas/privacy";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { isPlatformSuperAdmin } from "@/server/families/family-access";
import {
  notFoundOrNoAccessError,
  privacyRequestOpenError,
  revisionConflictError,
  stateConflictError,
} from "@/server/http/api-errors";

export type PrivacyRequestTargetRef = {
  resourceType: string;
  resourceId: string;
};

/** Requester-safe projection: staff assignment/internal fields are omitted. */
export type PrivacyRequestView = {
  requestId: string;
  type: PrivacyRequestType;
  requesterKind: PrivacyRequestRequesterKind;
  requesterUserId: string | null;
  subjectMemberId: string | null;
  familyId: string | null;
  submittedByUserId: string | null;
  channel: PrivacyRequestChannel;
  targetRefs: PrivacyRequestTargetRef[];
  summary: string | null;
  state: PrivacyRequestState;
  createdAt: string;
  updatedAt: string;
  slaTargetAt: string | null;
  firstResponseAt: string | null;
  resolvedAt: string | null;
  outcomeCode: string | null;
  outcomeSummary: string | null;
  requestRevision: number;
};

function isP2002(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function toIso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

/** Trims optional plain-text fields and stores empty input as null. */
export function normalizeOptionalPrivacyText(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeStoredTargetRefs(value: Prisma.JsonValue): PrivacyRequestTargetRef[] {
  if (!Array.isArray(value)) return [];
  const refs: PrivacyRequestTargetRef[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) continue;
    const record = item as Record<string, unknown>;
    if (typeof record.resourceType === "string" && typeof record.resourceId === "string") {
      refs.push({ resourceType: record.resourceType, resourceId: record.resourceId });
    }
  }
  return refs;
}

function canonicalTargetRefs(refs: readonly PrivacyRequestTargetRef[]): string {
  if (refs.length === 0) return "-";
  return [...refs]
    .map((ref) => `${ref.resourceType}:${ref.resourceId}`)
    .sort()
    .join("|");
}

/** Open-request uniqueness key for (subject, type, targetRefs). */
export function buildPrivacyRequestSubjectOpenKey(params: {
  subjectKey: string;
  type: PrivacyRequestType;
  targetRefs: readonly PrivacyRequestTargetRef[];
}): string {
  return `${params.subjectKey}:${params.type}:${canonicalTargetRefs(params.targetRefs)}`;
}

export function buildPrivacyRequestOpenKey(params: {
  requesterUserId: string;
  type: PrivacyRequestType;
  targetRefs: readonly PrivacyRequestTargetRef[];
}): string {
  return buildPrivacyRequestSubjectOpenKey({
    subjectKey: `user:${params.requesterUserId}`,
    type: params.type,
    targetRefs: params.targetRefs,
  });
}

export function toPrivacyRequestView(row: PrivacyRequest): PrivacyRequestView {
  return {
    requestId: row.id,
    type: row.type as PrivacyRequestType,
    requesterKind: row.requesterKind as PrivacyRequestRequesterKind,
    requesterUserId: row.requesterUserId,
    subjectMemberId: row.subjectMemberId,
    familyId: row.familyId,
    submittedByUserId: row.submittedByUserId,
    channel: row.channel as PrivacyRequestChannel,
    targetRefs: normalizeStoredTargetRefs(row.targetRefs),
    summary: row.summary,
    state: row.state as PrivacyRequestState,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    slaTargetAt: toIso(row.slaTargetAt),
    firstResponseAt: toIso(row.firstResponseAt),
    resolvedAt: toIso(row.resolvedAt),
    outcomeCode: row.outcomeCode,
    outcomeSummary: row.outcomeSummary,
    requestRevision: row.requestRevision,
  };
}

export function privacyActorRoleSummary(actor: Pick<User, "status" | "platformRole">): string {
  return isPlatformSuperAdmin(actor) ? "platform_super_admin" : "user";
}

export function calculatePrivacyRequestSlaTarget(receivedAt: Date): Date {
  return new Date(receivedAt.getTime() + PRIVACY_REQUEST_SLA_HOURS * 60 * 60 * 1000);
}

export async function createOwnPrivacyRequest(params: {
  db: PrismaClient;
  actor: User;
  input: CreateMyPrivacyRequestInput;
  requestId: string;
  now?: Date;
}): Promise<PrivacyRequestView> {
  const { db, actor, input, requestId } = params;
  const now = params.now ?? new Date();
  const targetRefs = input.targetRefs ?? [];
  const trimmedSummary = input.summary?.trim() ?? "";
  const summary = trimmedSummary.length > 0 ? trimmedSummary : null;
  const openKey = buildPrivacyRequestOpenKey({
    requesterUserId: actor.id,
    type: input.type,
    targetRefs,
  });
  try {
    return await db.$transaction(async (tx) => {
      const created = await tx.privacyRequest.create({
        data: {
          id: randomUUID(),
          type: input.type,
          requesterKind: "user",
          requesterUserId: actor.id,
          submittedByUserId: actor.id,
          channel: "in_app_user",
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
        targetType: "privacy_request",
        targetId: created.id,
        outcome: "success",
        requestId,
        changeSummary: {
          type: created.type,
          state: "received",
          requestRevision: 1,
        },
      });
      return toPrivacyRequestView(created);
    }, DB_TRANSACTION_OPTIONS);
  } catch (error) {
    if (isP2002(error)) throw privacyRequestOpenError();
    throw error;
  }
}

export async function listOwnPrivacyRequests(params: {
  db: PrismaClient;
  actor: User;
}): Promise<PrivacyRequestView[]> {
  const rows = await params.db.privacyRequest.findMany({
    where: { requesterKind: "user", requesterUserId: params.actor.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  return rows.map(toPrivacyRequestView);
}

export async function getOwnPrivacyRequest(params: {
  db: PrismaClient;
  actor: User;
  requestId: string;
}): Promise<PrivacyRequestView> {
  const { db, actor, requestId } = params;
  if (!isUuid(requestId)) throw notFoundOrNoAccessError();
  const row = await db.privacyRequest.findFirst({
    where: { id: requestId, requesterKind: "user", requesterUserId: actor.id },
  });
  if (!row) throw notFoundOrNoAccessError();
  return toPrivacyRequestView(row);
}

export async function withdrawOwnPrivacyRequest(params: {
  db: PrismaClient;
  actor: User;
  requestId: string;
  input: WithdrawMyPrivacyRequestInput;
  auditRequestId: string;
  now?: Date;
}): Promise<PrivacyRequestView> {
  const { db, actor, requestId, input, auditRequestId } = params;
  const now = params.now ?? new Date();
  if (!isUuid(requestId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    const row = await tx.privacyRequest.findFirst({
      where: { id: requestId, requesterKind: "user", requesterUserId: actor.id },
    });
    if (!row) throw notFoundOrNoAccessError();
    if (row.requestRevision !== input.expectedRequestRevision) throw revisionConflictError();
    const openStates = PRIVACY_REQUEST_OPEN_STATES as readonly string[];
    if (!openStates.includes(row.state)) {
      throw stateConflictError("คำขอนี้ปิดแล้วไม่สามารถยกเลิกได้");
    }
    const updatedCount = await tx.privacyRequest.updateMany({
      where: {
        id: row.id,
        requesterKind: "user",
        requesterUserId: actor.id,
        state: row.state,
        requestRevision: input.expectedRequestRevision,
      },
      data: {
        state: "withdrawn",
        openKey: null,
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
      actorUserId: actor.id,
      actorRoleSummary: privacyActorRoleSummary(actor),
      targetType: "privacy_request",
      targetId: updated.id,
      outcome: "success",
      requestId: auditRequestId,
      changeSummary: {
        fromState: row.state,
        toState: "withdrawn",
        requestRevisionBefore: row.requestRevision,
        requestRevisionAfter: updated.requestRevision,
      },
    });
    return toPrivacyRequestView(updated);
  }, DB_TRANSACTION_OPTIONS);
}

export async function assertOwnPrivacyRequestAccess(params: {
  db: PrismaClient;
  actor: User;
  requestId: string | null | undefined;
}): Promise<void> {
  const { db, actor, requestId } = params;
  if (!requestId || !isUuid(requestId)) throw notFoundOrNoAccessError();
  const row = await db.privacyRequest.findFirst({
    where: { id: requestId, requesterKind: "user", requesterUserId: actor.id },
    select: { id: true },
  });
  if (!row) throw notFoundOrNoAccessError();
}
