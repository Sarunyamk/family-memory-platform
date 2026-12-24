import type { Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { MEMBER_AUDIT_ACTIONS } from "@/domain/constants/members";
import { TREE_ROOT_SCOPE_KEY_FAMILY, treeRootScopeKeyForGroup } from "@/domain/constants/tree";
import type { SetTreeRootInput } from "@/domain/schemas/relationship";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  notFoundOrNoAccessError,
  revisionConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import {
  memberActorRoleSummary,
  requireFamilyTreeRootAccess,
  requireGroupTreeRootAccess,
} from "./member-access";

export type TreeRootResult = {
  scope: "family" | "group";
  familyId: string;
  groupId: string | null;
  memberIds: string[];
  treeRevision: number;
};

async function assertRootMembersActive(
  tx: Prisma.TransactionClient,
  familyId: string,
  memberIds: readonly string[],
): Promise<string[]> {
  const normalized = memberIds.map((id) => id.toLowerCase());
  const members = await tx.member.findMany({
    where: { familyId, deletedAt: null, id: { in: normalized } },
    select: { id: true },
  });
  const found = new Set(members.map((member) => member.id));
  if (found.size !== normalized.length || normalized.some((id) => !found.has(id))) {
    throw validationFailedError([{ field: "memberIds", code: "INVALID_MEMBER" }]);
  }
  return normalized;
}

export async function setFamilyTreeRoot(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  input: SetTreeRootInput;
  requestId: string;
}): Promise<TreeRootResult> {
  const { db, actor, familyId, input, requestId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `tree:${familyId}`);
    const access = await requireFamilyTreeRootAccess(tx, actor, familyId);
    if (access.family.treeRevision !== input.expectedTreeRevision) {
      throw revisionConflictError();
    }
    const memberIds = await assertRootMembersActive(tx, familyId, input.memberIds);
    const previous = await tx.treeRoot.findUnique({
      where: {
        familyId_scopeKey: { familyId, scopeKey: TREE_ROOT_SCOPE_KEY_FAMILY },
      },
      select: { rootMemberIds: true },
    });
    await tx.treeRoot.upsert({
      where: {
        familyId_scopeKey: { familyId, scopeKey: TREE_ROOT_SCOPE_KEY_FAMILY },
      },
      create: {
        familyId,
        groupId: null,
        scopeKey: TREE_ROOT_SCOPE_KEY_FAMILY,
        rootMemberIds: memberIds,
        updatedByUserId: actor.id,
      },
      update: { rootMemberIds: memberIds, updatedByUserId: actor.id },
    });
    const family = await tx.family.update({
      where: { id: familyId },
      data: { treeRevision: { increment: 1 } },
      select: { treeRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.treeRootChange,
      actorUserId: actor.id,
      actorRoleSummary: memberActorRoleSummary(actor, access.membership?.roles),
      familyId,
      targetType: "family",
      targetId: familyId,
      outcome: "success",
      requestId,
      changeSummary: {
        scope: "family",
        previousRootMemberIds: previous?.rootMemberIds ?? null,
        rootMemberIds: memberIds,
        treeRevisionBefore: access.family.treeRevision,
        treeRevisionAfter: family.treeRevision,
      },
    });
    return {
      scope: "family" as const,
      familyId,
      groupId: null,
      memberIds,
      treeRevision: family.treeRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function setGroupTreeRoot(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  groupId: string;
  input: SetTreeRootInput;
  requestId: string;
}): Promise<TreeRootResult> {
  const { db, actor, familyId, groupId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(groupId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `tree:${familyId}`);
    const { access } = await requireGroupTreeRootAccess({
      db: tx,
      actor,
      familyId,
      groupId,
    });
    if (access.family.treeRevision !== input.expectedTreeRevision) {
      throw revisionConflictError();
    }
    const memberIds = await assertRootMembersActive(tx, familyId, input.memberIds);
    const scopeKey = treeRootScopeKeyForGroup(groupId);
    const previous = await tx.treeRoot.findUnique({
      where: { familyId_scopeKey: { familyId, scopeKey } },
      select: { rootMemberIds: true },
    });
    await tx.treeRoot.upsert({
      where: { familyId_scopeKey: { familyId, scopeKey } },
      create: {
        familyId,
        groupId,
        scopeKey,
        rootMemberIds: memberIds,
        updatedByUserId: actor.id,
      },
      update: { rootMemberIds: memberIds, updatedByUserId: actor.id },
    });
    const family = await tx.family.update({
      where: { id: familyId },
      data: { treeRevision: { increment: 1 } },
      select: { treeRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.treeRootChange,
      actorUserId: actor.id,
      actorRoleSummary: memberActorRoleSummary(actor, access.membership?.roles),
      familyId,
      groupId,
      targetType: "group",
      targetId: groupId,
      outcome: "success",
      requestId,
      changeSummary: {
        scope: "group",
        groupId,
        previousRootMemberIds: previous?.rootMemberIds ?? null,
        rootMemberIds: memberIds,
        treeRevisionBefore: access.family.treeRevision,
        treeRevisionAfter: family.treeRevision,
      },
    });
    return {
      scope: "group" as const,
      familyId,
      groupId,
      memberIds,
      treeRevision: family.treeRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function assertFamilyTreeRootReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
}): Promise<void> {
  await requireFamilyTreeRootAccess(params.db, params.actor, params.familyId);
}

export async function assertGroupTreeRootReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  groupId: string;
}): Promise<void> {
  await requireGroupTreeRootAccess({
    db: params.db,
    actor: params.actor,
    familyId: params.familyId,
    groupId: params.groupId,
  });
}
