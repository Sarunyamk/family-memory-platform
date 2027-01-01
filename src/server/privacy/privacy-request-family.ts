import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient, PrivacyRequest, User } from "@/generated/prisma/client";
import {
  PRIVACY_REQUEST_AUDIT_ACTIONS,
  PRIVACY_REQUEST_OPEN_STATES,
  type PrivacyRequestFamilyHelperRole,
  type PrivacyRequestState,
} from "@/domain/constants/privacy";
import type {
  CreateFamilyPrivacyRequestInput,
  TriagePrivacyRequestInput,
  WithdrawMyPrivacyRequestInput,
} from "@/domain/schemas/privacy";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { requireActiveFamilyMembership, type DbClient } from "@/server/families/family-access";
import {
  forbiddenError,
  notFoundOrNoAccessError,
  privacyRequestOpenError,
  revisionConflictError,
  stateConflictError,
} from "@/server/http/api-errors";
import {
  buildPrivacyRequestSubjectOpenKey,
  calculatePrivacyRequestSlaTarget,
  normalizeOptionalPrivacyText,
  toPrivacyRequestView,
  type PrivacyRequestView,
} from "./privacy-requests";

type FamilyPrivacyHelperContext = {
  actor: User;
  role: PrivacyRequestFamilyHelperRole;
};

type FamilyVisibilityClause = {
  familyId: string;
  requesterKind: "member_without_user";
  channel: "in_app_family";
};

/** Family Owner/Editor helper role priority for audit/projection metadata. */
export function resolveFamilyPrivacyRole(
  roles: readonly string[],
): PrivacyRequestFamilyHelperRole | null {
  if (roles.includes("family_owner")) return "family_owner";
  if (roles.includes("family_editor")) return "family_editor";
  return null;
}

function familyVisibilityClause(familyId: string): FamilyVisibilityClause {
  return { familyId, requesterKind: "member_without_user", channel: "in_app_family" };
}

async function requireFamilyPrivacyHelper(
  db: DbClient,
  actor: User,
  familyId: string,
): Promise<FamilyPrivacyHelperContext> {
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const role = resolveFamilyPrivacyRole(access.membership.roles);
  if (!role) throw forbiddenError();
  return { actor: access.actor, role };
}

function isP2002(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

export async function createFamilyPrivacyRequest(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  input: CreateFamilyPrivacyRequestInput;
  requestId: string;
  now?: Date;
}): Promise<PrivacyRequestView> {
  const { db, actor, familyId, input, requestId } = params;
  const now = params.now ?? new Date();
  if (!isUuid(familyId) || !isUuid(input.memberId)) throw notFoundOrNoAccessError();
  const targetRefs = input.targetRefs ?? [];
  const summary = normalizeOptionalPrivacyText(input.summary);
  try {
    return await db.$transaction(async (tx) => {
      const helper = await requireFamilyPrivacyHelper(tx, actor, familyId);
      const member = await tx.member.findFirst({
        where: { id: input.memberId, familyId, deletedAt: null },
        select: { id: true, ownerUserId: true },
      });
      if (!member) throw notFoundOrNoAccessError();
      if (member.ownerUserId) throw forbiddenError();
      const openKey = buildPrivacyRequestSubjectOpenKey({
        subjectKey: `member:${member.id}`,
        type: input.type,
        targetRefs,
      });
      const created = await tx.privacyRequest.create({
        data: {
          id: randomUUID(),
          type: input.type,
          requesterKind: "member_without_user",
          requesterUserId: null,
          subjectMemberId: member.id,
          familyId,
          submittedByUserId: helper.actor.id,
          channel: "in_app_family",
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
        actorUserId: helper.actor.id,
        actorRoleSummary: helper.role,
        familyId,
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
      return toPrivacyRequestView(created);
    }, DB_TRANSACTION_OPTIONS);
  } catch (error) {
    if (isP2002(error)) throw privacyRequestOpenError();
    throw error;
  }
}

export async function getFamilyPrivacyRequest(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId: string;
}): Promise<PrivacyRequestView> {
  const { db, actor, familyId, requestId } = params;
  await requireFamilyPrivacyHelper(db, actor, familyId);
  if (!isUuid(requestId)) throw notFoundOrNoAccessError();
  const row = await db.privacyRequest.findFirst({
    where: { id: requestId, ...familyVisibilityClause(familyId) },
  });
  if (!row) throw notFoundOrNoAccessError();
  return toPrivacyRequestView(row);
}

type FamilyTransitionContext = {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId: string;
  auditRequestId: string;
  now?: Date;
};

type FamilyTransitionSpec = {
  expectedRequestRevision: number;
  allowedFrom: readonly PrivacyRequestState[];
  toState: PrivacyRequestState;
  closed?: boolean;
  build: (
    row: PrivacyRequest,
    helper: FamilyPrivacyHelperContext,
    now: Date,
  ) => {
    data: Prisma.PrivacyRequestUpdateManyMutationInput;
    summaryExtra?: Record<string, unknown>;
  };
};

async function applyFamilyPrivacyTransition(
  context: FamilyTransitionContext,
  spec: FamilyTransitionSpec,
): Promise<PrivacyRequestView> {
  const now = context.now ?? new Date();
  if (!isUuid(context.familyId) || !isUuid(context.requestId)) throw notFoundOrNoAccessError();
  return context.db.$transaction(async (tx) => {
    const helper = await requireFamilyPrivacyHelper(tx, context.actor, context.familyId);
    const visibility = familyVisibilityClause(context.familyId);
    const row = await tx.privacyRequest.findFirst({
      where: { id: context.requestId, ...visibility },
    });
    if (!row) throw notFoundOrNoAccessError();
    if (row.requestRevision !== spec.expectedRequestRevision) throw revisionConflictError();
    if (!spec.allowedFrom.includes(row.state as PrivacyRequestState)) {
      throw stateConflictError("ไม่สามารถเปลี่ยนสถานะคำขอจากสถานะปัจจุบันได้");
    }
    const computed = spec.build(row, helper, now);
    const closed = spec.closed ?? false;
    const updatedCount = await tx.privacyRequest.updateMany({
      where: {
        id: row.id,
        ...visibility,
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
      actorUserId: helper.actor.id,
      actorRoleSummary: helper.role,
      familyId: context.familyId,
      targetType: "privacy_request",
      targetId: updated.id,
      outcome: "success",
      requestId: context.auditRequestId,
      changeSummary: {
        fromState: row.state,
        toState: spec.toState,
        requestRevisionBefore: row.requestRevision,
        requestRevisionAfter: updated.requestRevision,
        ...(computed.summaryExtra ?? {}),
      },
    });
    return toPrivacyRequestView(updated);
  }, DB_TRANSACTION_OPTIONS);
}

export async function triageFamilyPrivacyRequest(
  params: FamilyTransitionContext & { input: TriagePrivacyRequestInput },
): Promise<PrivacyRequestView> {
  return applyFamilyPrivacyTransition(params, {
    expectedRequestRevision: params.input.expectedRequestRevision,
    allowedFrom: ["received"],
    toState: "triage",
    build: (row, helper, now) => ({
      data: {
        assignedRole: helper.role,
        firstResponseAt: row.firstResponseAt ?? now,
      },
      summaryExtra: { assignedRole: helper.role },
    }),
  });
}

export async function withdrawFamilyPrivacyRequest(
  params: FamilyTransitionContext & { input: WithdrawMyPrivacyRequestInput },
): Promise<PrivacyRequestView> {
  return applyFamilyPrivacyTransition(params, {
    expectedRequestRevision: params.input.expectedRequestRevision,
    allowedFrom: PRIVACY_REQUEST_OPEN_STATES,
    toState: "withdrawn",
    closed: true,
    build: () => ({ data: {} }),
  });
}

export async function assertFamilyPrivacyRequestAccess(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  requestId?: string | null;
}): Promise<void> {
  const { db, actor, familyId, requestId } = params;
  await requireFamilyPrivacyHelper(db, actor, familyId);
  if (!requestId) return;
  if (!isUuid(requestId)) throw notFoundOrNoAccessError();
  const row = await db.privacyRequest.findFirst({
    where: { id: requestId, ...familyVisibilityClause(familyId) },
    select: { id: true },
  });
  if (!row) throw notFoundOrNoAccessError();
}
