import type { Prisma, PrismaClient, Relationship, User } from "@/generated/prisma/client";
import { MEMBER_AUDIT_ACTIONS, MEMBER_RESTORE_WINDOW_DAYS } from "@/domain/constants/members";
import {
  RELATIONSHIP_SUBTYPES_BY_KIND,
  type RelationshipSubtype,
} from "@/domain/constants/relationships";
import type {
  CreateRelationshipInput,
  DeleteRelationshipInput,
  RestoreRelationshipInput,
  UpdateRelationshipInput,
} from "@/domain/schemas/relationship";
import {
  collectRelationshipWarnings,
  wouldCreateParentCycle,
  type GraphRelationshipEdge,
} from "@/domain/tree/invariants";
import { buildParentSetKey } from "@/domain/tree/sibling-order";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  confirmRequiredError,
  forbiddenError,
  notFoundOrNoAccessError,
  revisionConflictError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { requireFamilyMemberOrSuperAdmin } from "@/server/families/family-access";
import {
  memberActorRoleSummary,
  requireGraphManagerAccess,
  requireRelationshipRestoreAccess,
} from "./member-access";
import type { BlindRestoreProjection } from "./member-lifecycle";
import { addChildToSiblingOrderTail, removeChildFromSiblingOrder } from "./sibling-order-store";

const RESTORE_WINDOW_MS = MEMBER_RESTORE_WINDOW_DAYS * 24 * 60 * 60 * 1000;

export type RelationshipView = {
  relationshipId: string;
  familyId: string;
  kind: "parent_child" | "partner";
  fromMemberId: string;
  toMemberId: string;
  subtype: RelationshipSubtype;
  roleLabel: string | null;
  startedYear: number | null;
  endedYear: number | null;
  createdAt: string;
  updatedAt: string;
};

class RelationshipRestoreDeniedError extends Error {
  constructor() {
    super("relationship restore denied");
    this.name = "RelationshipRestoreDeniedError";
  }
}

function toRelationshipView(row: Relationship): RelationshipView {
  return {
    relationshipId: row.id,
    familyId: row.familyId,
    kind: row.kind,
    fromMemberId: row.fromMemberId,
    toMemberId: row.toMemberId,
    subtype: row.subtype as RelationshipSubtype,
    roleLabel: row.roleLabel,
    startedYear: row.startedYear,
    endedYear: row.endedYear,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function canonicalizeEndpoints(
  kind: "parent_child" | "partner",
  fromMemberId: string,
  toMemberId: string,
): { fromMemberId: string; toMemberId: string; activeKey: string } {
  const from = fromMemberId.toLowerCase();
  const to = toMemberId.toLowerCase();
  if (kind === "partner" && from > to) {
    return { fromMemberId: to, toMemberId: from, activeKey: `partner:${to}:${from}` };
  }
  return { fromMemberId: from, toMemberId: to, activeKey: `${kind}:${from}:${to}` };
}

function validateRelationshipShape(params: {
  kind: "parent_child" | "partner";
  subtype: RelationshipSubtype;
  startedYear: number | null;
  endedYear: number | null;
}): void {
  const { kind, subtype, startedYear, endedYear } = params;
  const allowed = RELATIONSHIP_SUBTYPES_BY_KIND[kind] as readonly string[];
  if (!allowed.includes(subtype)) {
    throw validationFailedError([{ field: "subtype", code: "INVALID_FOR_KIND" }]);
  }
  if (kind === "parent_child" && (startedYear !== null || endedYear !== null)) {
    throw validationFailedError([{ field: "startedYear", code: "NOT_ALLOWED_FOR_KIND" }]);
  }
  if (kind === "partner" && startedYear !== null && endedYear !== null && endedYear < startedYear) {
    throw validationFailedError([{ field: "endedYear", code: "BEFORE_STARTED_YEAR" }]);
  }
}

async function loadActiveGraphRelationships(
  tx: Prisma.TransactionClient,
  familyId: string,
): Promise<Relationship[]> {
  return tx.relationship.findMany({
    where: {
      familyId,
      deletedAt: null,
      fromMember: { deletedAt: null },
      toMember: { deletedAt: null },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}

function toGraphEdges(rows: ReadonlyArray<Relationship>): GraphRelationshipEdge[] {
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    fromMemberId: row.fromMemberId,
    toMemberId: row.toMemberId,
    subtype: row.subtype as RelationshipSubtype,
  }));
}

export async function createRelationship(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  input: CreateRelationshipInput;
  requestId: string;
}): Promise<{ relationship: RelationshipView; warnings: string[]; treeRevision: number }> {
  const { db, actor, familyId, input, requestId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `tree:${familyId}`);
    const access = await requireGraphManagerAccess(tx, actor, familyId);
    if (access.family.treeRevision !== input.expectedTreeRevision) {
      throw revisionConflictError();
    }
    const endpoints = canonicalizeEndpoints(input.kind, input.fromMemberId, input.toMemberId);
    const members = await tx.member.findMany({
      where: {
        familyId,
        deletedAt: null,
        id: { in: [endpoints.fromMemberId, endpoints.toMemberId] },
      },
      select: { id: true },
    });
    if (members.length !== 2) throw notFoundOrNoAccessError();

    const existingActive = await tx.relationship.findUnique({
      where: { activeKey: endpoints.activeKey },
      select: { id: true },
    });
    if (existingActive) throw stateConflictError("มีความสัมพันธ์นี้อยู่แล้ว");

    const activeRows = await loadActiveGraphRelationships(tx, familyId);
    const edges = toGraphEdges(activeRows);
    if (
      input.kind === "parent_child" &&
      wouldCreateParentCycle({
        edges,
        parentId: endpoints.fromMemberId,
        childId: endpoints.toMemberId,
      })
    ) {
      throw stateConflictError("ความสัมพันธ์นี้ทำให้เกิดวงจรพ่อแม่-ลูก");
    }
    const warnings = collectRelationshipWarnings({
      edges,
      kind: input.kind,
      fromMemberId: endpoints.fromMemberId,
      toMemberId: endpoints.toMemberId,
      subtype: input.subtype,
    });
    if (warnings.length > 0 && !input.confirmWarnings) {
      throw confirmRequiredError({ warnings });
    }

    let childParentIds: string[] = [];
    if (input.kind === "parent_child") {
      childParentIds = activeRows
        .filter((row) => row.kind === "parent_child" && row.toMemberId === endpoints.toMemberId)
        .map((row) => row.fromMemberId);
    }
    const oldParentSetKey =
      input.kind === "parent_child" && childParentIds.length > 0
        ? buildParentSetKey(childParentIds)
        : null;

    const created = await tx.relationship.create({
      data: {
        familyId,
        kind: input.kind,
        fromMemberId: endpoints.fromMemberId,
        toMemberId: endpoints.toMemberId,
        subtype: input.subtype,
        roleLabel: input.roleLabel ?? null,
        startedYear: input.kind === "partner" ? (input.startedYear ?? null) : null,
        endedYear: input.kind === "partner" ? (input.endedYear ?? null) : null,
        activeKey: endpoints.activeKey,
      },
    });

    if (input.kind === "parent_child") {
      const nextParentIds = [...childParentIds, endpoints.fromMemberId];
      const newParentSetKey = buildParentSetKey(nextParentIds);
      if (oldParentSetKey && oldParentSetKey !== newParentSetKey) {
        await removeChildFromSiblingOrder(tx, familyId, oldParentSetKey, endpoints.toMemberId);
      }
      await addChildToSiblingOrderTail(tx, familyId, newParentSetKey, endpoints.toMemberId);
    }

    const family = await tx.family.update({
      where: { id: familyId },
      data: { treeRevision: { increment: 1 } },
      select: { treeRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.relationshipChange,
      actorUserId: actor.id,
      actorRoleSummary: memberActorRoleSummary(actor, access.membership?.roles),
      familyId,
      targetType: "relationship",
      targetId: created.id,
      outcome: "success",
      requestId,
      changeSummary: {
        change: "create",
        kind: created.kind,
        subtype: created.subtype,
        fromMemberId: created.fromMemberId,
        toMemberId: created.toMemberId,
        warningsConfirmed: warnings.length > 0,
        treeRevisionBefore: access.family.treeRevision,
        treeRevisionAfter: family.treeRevision,
      },
    });
    return {
      relationship: toRelationshipView(created),
      warnings,
      treeRevision: family.treeRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function updateRelationship(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  relationshipId: string;
  input: UpdateRelationshipInput;
  requestId: string;
}): Promise<{ relationship: RelationshipView; warnings: string[]; treeRevision: number }> {
  const { db, actor, familyId, relationshipId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(relationshipId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `tree:${familyId}`);
    const access = await requireGraphManagerAccess(tx, actor, familyId);
    const relationship = await tx.relationship.findFirst({
      where: { id: relationshipId, familyId, deletedAt: null },
    });
    if (!relationship) throw notFoundOrNoAccessError();
    if (access.family.treeRevision !== input.expectedTreeRevision) {
      throw revisionConflictError();
    }

    const nextSubtype = (input.subtype ?? relationship.subtype) as RelationshipSubtype;
    const nextRoleLabel = input.roleLabel !== undefined ? input.roleLabel : relationship.roleLabel;
    const nextStartedYear =
      input.startedYear !== undefined ? input.startedYear : relationship.startedYear;
    const nextEndedYear = input.endedYear !== undefined ? input.endedYear : relationship.endedYear;
    validateRelationshipShape({
      kind: relationship.kind,
      subtype: nextSubtype,
      startedYear: nextStartedYear,
      endedYear: nextEndedYear,
    });

    let warnings: string[] = [];
    if (
      relationship.kind === "parent_child" &&
      nextSubtype === "biological" &&
      relationship.subtype !== "biological"
    ) {
      const activeRows = await loadActiveGraphRelationships(tx, familyId);
      warnings = collectRelationshipWarnings({
        edges: toGraphEdges(activeRows),
        kind: "parent_child",
        fromMemberId: relationship.fromMemberId,
        toMemberId: relationship.toMemberId,
        subtype: "biological",
        excludingRelationshipId: relationship.id,
      });
      if (warnings.length > 0 && !input.confirmWarnings) {
        throw confirmRequiredError({ warnings });
      }
    }

    const changedFields: string[] = [];
    if (nextSubtype !== relationship.subtype) changedFields.push("subtype");
    if (nextRoleLabel !== relationship.roleLabel) changedFields.push("roleLabel");
    if (nextStartedYear !== relationship.startedYear) changedFields.push("startedYear");
    if (nextEndedYear !== relationship.endedYear) changedFields.push("endedYear");
    if (changedFields.length === 0) {
      return {
        relationship: toRelationshipView(relationship),
        warnings,
        treeRevision: access.family.treeRevision,
      };
    }

    const updated = await tx.relationship.update({
      where: { id: relationship.id },
      data: {
        subtype: nextSubtype,
        roleLabel: nextRoleLabel,
        startedYear: nextStartedYear,
        endedYear: nextEndedYear,
      },
    });
    const family = await tx.family.update({
      where: { id: familyId },
      data: { treeRevision: { increment: 1 } },
      select: { treeRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.relationshipChange,
      actorUserId: actor.id,
      actorRoleSummary: memberActorRoleSummary(actor, access.membership?.roles),
      familyId,
      targetType: "relationship",
      targetId: relationship.id,
      outcome: "success",
      requestId,
      changeSummary: {
        change: "update",
        kind: updated.kind,
        subtype: updated.subtype,
        fields: changedFields,
        warningsConfirmed: warnings.length > 0,
        treeRevisionBefore: access.family.treeRevision,
        treeRevisionAfter: family.treeRevision,
      },
    });
    return {
      relationship: toRelationshipView(updated),
      warnings,
      treeRevision: family.treeRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function deleteRelationship(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  relationshipId: string;
  input: DeleteRelationshipInput;
  requestId: string;
}): Promise<{ relationshipId: string; deletedAt: string; treeRevision: number }> {
  const { db, actor, familyId, relationshipId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(relationshipId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `tree:${familyId}`);
    const access = await requireGraphManagerAccess(tx, actor, familyId);
    const relationship = await tx.relationship.findFirst({
      where: { id: relationshipId, familyId, deletedAt: null },
    });
    if (!relationship) throw notFoundOrNoAccessError();
    if (access.family.treeRevision !== input.expectedTreeRevision) {
      throw revisionConflictError();
    }

    let oldParentSetKey: string | null = null;
    if (relationship.kind === "parent_child") {
      const activeRows = await loadActiveGraphRelationships(tx, familyId);
      const parentIds = activeRows
        .filter((row) => row.kind === "parent_child" && row.toMemberId === relationship.toMemberId)
        .map((row) => row.fromMemberId);
      if (parentIds.length > 0) oldParentSetKey = buildParentSetKey(parentIds);
    }

    const now = new Date();
    const updated = await tx.relationship.update({
      where: { id: relationship.id },
      data: { deletedAt: now, activeKey: null },
    });
    if (oldParentSetKey && relationship.kind === "parent_child") {
      await removeChildFromSiblingOrder(tx, familyId, oldParentSetKey, relationship.toMemberId);
    }
    const family = await tx.family.update({
      where: { id: familyId },
      data: { treeRevision: { increment: 1 } },
      select: { treeRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.relationshipChange,
      actorUserId: actor.id,
      actorRoleSummary: memberActorRoleSummary(actor, access.membership?.roles),
      familyId,
      targetType: "relationship",
      targetId: relationship.id,
      outcome: "success",
      requestId,
      changeSummary: {
        change: "delete",
        kind: relationship.kind,
        subtype: relationship.subtype,
        deletedAt: (updated.deletedAt ?? now).toISOString(),
        treeRevisionBefore: access.family.treeRevision,
        treeRevisionAfter: family.treeRevision,
      },
    });
    return {
      relationshipId: relationship.id,
      deletedAt: (updated.deletedAt ?? now).toISOString(),
      treeRevision: family.treeRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function restoreRelationship(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  relationshipId: string;
  input: RestoreRelationshipInput;
  requestId: string;
}): Promise<BlindRestoreProjection> {
  const { db, actor, familyId, relationshipId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(relationshipId)) throw notFoundOrNoAccessError();
  try {
    return await db.$transaction(async (tx) => {
      await acquireTransactionAdvisoryLock(tx, `tree:${familyId}`);
      const access = await requireFamilyMemberOrSuperAdmin(tx, actor, familyId);
      const relationship = await tx.relationship.findFirst({
        where: { id: relationshipId, familyId },
      });
      if (!relationship) throw notFoundOrNoAccessError();
      if (!access.isSuperAdmin && !access.membership?.roles.includes("family_owner")) {
        throw new RelationshipRestoreDeniedError();
      }
      if (!relationship.deletedAt) {
        throw stateConflictError("ความสัมพันธ์นี้ไม่ได้อยู่ในถังขยะ");
      }
      const now = new Date();
      if (now.getTime() - relationship.deletedAt.getTime() > RESTORE_WINDOW_MS) {
        throw stateConflictError("หมดระยะเวลากู้คืนภายใน 30 วันแล้ว");
      }
      if (access.family.treeRevision !== input.expectedTreeRevision) {
        throw revisionConflictError();
      }
      const endpoints = canonicalizeEndpoints(
        relationship.kind,
        relationship.fromMemberId,
        relationship.toMemberId,
      );
      const members = await tx.member.findMany({
        where: {
          familyId,
          deletedAt: null,
          id: { in: [endpoints.fromMemberId, endpoints.toMemberId] },
        },
        select: { id: true },
      });
      if (members.length !== 2) {
        throw stateConflictError("สมาชิกในความสัมพันธ์นี้ถูกลบอยู่ ไม่สามารถกู้คืนได้");
      }
      const duplicate = await tx.relationship.findUnique({
        where: { activeKey: endpoints.activeKey },
        select: { id: true },
      });
      if (duplicate && duplicate.id !== relationship.id) {
        throw stateConflictError("มีความสัมพันธ์นี้อยู่แล้ว");
      }
      const activeRows = await loadActiveGraphRelationships(tx, familyId);
      const edges = toGraphEdges(activeRows);
      if (
        relationship.kind === "parent_child" &&
        wouldCreateParentCycle({
          edges,
          parentId: endpoints.fromMemberId,
          childId: endpoints.toMemberId,
          excludingRelationshipId: relationship.id,
        })
      ) {
        throw stateConflictError("การกู้คืนความสัมพันธ์นี้ทำให้เกิดวงจรพ่อแม่-ลูก");
      }
      const warnings = collectRelationshipWarnings({
        edges,
        kind: relationship.kind,
        fromMemberId: endpoints.fromMemberId,
        toMemberId: endpoints.toMemberId,
        subtype: relationship.subtype as RelationshipSubtype,
        excludingRelationshipId: relationship.id,
      });
      if (warnings.length > 0 && !input.confirmWarnings) {
        throw confirmRequiredError({ warnings });
      }
      const previousDeletion = await tx.deletionLedger.findFirst({
        where: { entityType: "relationship", entityId: relationship.id, kind: "soft_delete" },
        orderBy: [{ occurredAt: "desc" }],
        select: { actorUserId: true },
      });

      await tx.relationship.update({
        where: { id: relationship.id },
        data: {
          deletedAt: null,
          activeKey: endpoints.activeKey,
          fromMemberId: endpoints.fromMemberId,
          toMemberId: endpoints.toMemberId,
        },
      });
      if (relationship.kind === "parent_child") {
        const afterRows = await loadActiveGraphRelationships(tx, familyId);
        const parentIds = afterRows
          .filter((row) => row.kind === "parent_child" && row.toMemberId === endpoints.toMemberId)
          .map((row) => row.fromMemberId);
        if (parentIds.length > 0) {
          await addChildToSiblingOrderTail(
            tx,
            familyId,
            buildParentSetKey(parentIds),
            endpoints.toMemberId,
          );
        }
      }
      const family = await tx.family.update({
        where: { id: familyId },
        data: { treeRevision: { increment: 1 } },
        select: { treeRevision: true },
      });
      const deletedAtIso = relationship.deletedAt.toISOString();
      const restoredAtIso = now.toISOString();
      await tx.deletionLedger.create({
        data: {
          entityType: "relationship",
          entityId: relationship.id,
          familyId,
          actorUserId: actor.id,
          kind: "restore",
          occurredAt: now,
          requestId,
          metadata: {
            deletedAt: deletedAtIso,
            refCount: 0,
            treeRevisionAfter: family.treeRevision,
          },
        },
      });
      await writeAuditEvent(tx, {
        action: MEMBER_AUDIT_ACTIONS.blindRestore,
        actorUserId: actor.id,
        actorRoleSummary: access.isSuperAdmin ? "platform_super_admin" : "family_owner",
        familyId,
        targetType: "relationship",
        targetId: relationship.id,
        outcome: "success",
        requestId,
        changeSummary: {
          resourceType: "relationship",
          deletedAt: deletedAtIso,
          restoredAt: restoredAtIso,
          originalOwnerUserId: null,
          refCount: 0,
          treeRevisionBefore: access.family.treeRevision,
          treeRevisionAfter: family.treeRevision,
        },
      });
      return {
        resourceType: "relationship" as const,
        resourceId: relationship.id,
        deletedAt: deletedAtIso,
        deletedByUserId: previousDeletion?.actorUserId ?? null,
        originalOwner: null,
        refCount: 0,
        restoredAt: restoredAtIso,
        treeRevision: family.treeRevision,
      };
    }, DB_TRANSACTION_OPTIONS);
  } catch (error) {
    if (error instanceof RelationshipRestoreDeniedError) {
      await writeAuditEvent(db, {
        action: MEMBER_AUDIT_ACTIONS.blindRestoreDenied,
        actorUserId: actor.id,
        actorRoleSummary: actor.platformRole ?? "family_member",
        familyId,
        targetType: "relationship",
        targetId: relationshipId,
        outcome: "denied",
        reason: "not_authorized",
        requestId,
        changeSummary: { resourceType: "relationship", attemptedAction: "restore" },
      }).catch(() => undefined);
      throw forbiddenError();
    }
    throw error;
  }
}

export async function assertRelationshipManagerReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  relationshipId?: string;
}): Promise<void> {
  const { db, actor, familyId, relationshipId } = params;
  await requireGraphManagerAccess(db, actor, familyId);
  if (!relationshipId) return;
  if (!isUuid(relationshipId)) throw notFoundOrNoAccessError();
  const relationship = await db.relationship.findFirst({
    where: { id: relationshipId, familyId },
    select: { id: true },
  });
  if (!relationship) throw notFoundOrNoAccessError();
}

export async function assertRelationshipRestoreReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  relationshipId: string;
}): Promise<void> {
  const { db, actor, familyId, relationshipId } = params;
  await requireRelationshipRestoreAccess({ db, actor, familyId });
  if (!isUuid(relationshipId)) throw notFoundOrNoAccessError();
  const relationship = await db.relationship.findFirst({
    where: { id: relationshipId, familyId },
    select: { id: true },
  });
  if (!relationship) throw notFoundOrNoAccessError();
}
