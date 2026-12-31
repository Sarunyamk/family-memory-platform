import type { GroupRole, Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { GROUP_ROLES } from "@/domain/constants/family-roles";
import type {
  AddGroupMembershipInput,
  AssignGroupOwnerInput,
  CreateGroupInput,
  GroupRevisionInput,
  UpdateGroupInput,
  UpdateGroupMembershipInput,
} from "@/domain/schemas/group";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  forbiddenError,
  groupInUseError,
  lastGroupOwnerError,
  notFoundOrNoAccessError,
  revisionConflictError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import {
  isPlatformSuperAdmin,
  requireFamilyMemberOrSuperAdmin,
  type DbClient,
} from "./family-access";
import { evaluateMemberCapabilitiesInFamily } from "./evaluate-member-capabilities";

type GroupSummary = {
  groupId: string;
  familyId: string;
  name: string;
  description: string | null;
  owner: { userId: string; username: string | null } | null;
  memberCount: number;
  groupRevision: number;
};

type GroupMutationResult = {
  groupId: string;
  groupRevision: number;
  authorizationRevision: number;
};

type GroupMembershipView = {
  groupId: string;
  userId: string;
  roles: GroupRole[];
  groupRevision: number;
  authorizationRevision: number;
};

function isForeignKeyConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2003"
  );
}

function canonicalGroupRoles(roles: readonly string[]): GroupRole[] {
  const set = new Set(roles);
  return GROUP_ROLES.filter((role) => set.has(role));
}

function actorRoleSummary(actor: User): string {
  return isPlatformSuperAdmin(actor) ? "platform_super_admin" : "family_owner";
}

async function loadGroupInFamily(
  tx: DbClient,
  familyId: string,
  groupId: string,
): Promise<{
  id: string;
  familyId: string;
  name: string;
  description: string | null;
  revision: number;
}> {
  if (!isUuid(groupId)) throw notFoundOrNoAccessError();
  const group = await tx.group.findUnique({
    where: { id: groupId },
    select: { id: true, familyId: true, name: true, description: true, revision: true },
  });
  if (!group || group.familyId !== familyId) throw notFoundOrNoAccessError();
  return group;
}

async function authorizeGroupManager(
  tx: Prisma.TransactionClient,
  actor: User,
  familyId: string,
  groupId?: string,
): Promise<Awaited<ReturnType<typeof requireFamilyMemberOrSuperAdmin>>> {
  await acquireTransactionAdvisoryLock(tx, `family-auth:${familyId}`);
  if (groupId) await loadGroupInFamily(tx, familyId, groupId);
  const context = await requireFamilyMemberOrSuperAdmin(tx, actor, familyId);
  if (context.isSuperAdmin) return context;

  const evaluated = await evaluateMemberCapabilitiesInFamily({
    db: tx,
    familyId,
    userId: actor.id,
    groupId: groupId ?? null,
  });
  if (!evaluated.capabilities["group.manage"]) throw forbiddenError();
  return context;
}

export async function assertGroupReplayAccess(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  groupId?: string | null;
}): Promise<void> {
  const { db, actor, familyId, groupId = null } = params;
  if (groupId) await loadGroupInFamily(db, familyId, groupId);
  const context = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  if (context.isSuperAdmin) return;
  const evaluated = await evaluateMemberCapabilitiesInFamily({
    db,
    familyId,
    userId: actor.id,
    groupId,
  });
  if (!evaluated.capabilities["group.manage"]) throw forbiddenError();
}

export async function listGroups(params: {
  actor: User;
  familyId: string;
  db: PrismaClient;
}): Promise<{ groups: GroupSummary[]; authorizationRevision: number }> {
  const { actor, familyId, db } = params;
  const { family } = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);

  const groups = await db.group.findMany({
    where: { familyId },
    include: {
      memberships: {
        select: { userId: true, roles: true, user: { select: { username: true } } },
      },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  return {
    authorizationRevision: family.authorizationRevision,
    groups: groups.map((group) => {
      const owner = group.memberships.find((item) => item.roles.includes("group_owner"));
      return {
        groupId: group.id,
        familyId: group.familyId,
        name: group.name,
        description: group.description,
        owner: owner ? { userId: owner.userId, username: owner.user.username } : null,
        memberCount: group.memberships.length,
        groupRevision: group.revision,
      };
    }),
  };
}

export async function createGroup(params: {
  actor: User;
  familyId: string;
  input: CreateGroupInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{
  groupId: string;
  familyId: string;
  name: string;
  description: string | null;
  ownerUserId: string | null;
  groupRevision: number;
  authorizationRevision: number;
}> {
  const { actor, familyId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    await authorizeGroupManager(tx, actor, familyId);

    let ownerUserId: string | null = null;
    if (input.ownerUserId) {
      ownerUserId = input.ownerUserId;
      const targetMembership = await tx.membership.findUnique({
        where: { familyId_userId: { familyId, userId: ownerUserId } },
        include: { user: { select: { status: true } } },
      });
      if (!targetMembership || targetMembership.user.status !== "active") {
        throw validationFailedError([{ field: "ownerUserId", code: "INVALID_MEMBER" }]);
      }
    }

    const group = await tx.group.create({
      data: {
        familyId,
        name: input.name,
        description: input.description ?? null,
        revision: 1,
      },
    });

    if (ownerUserId) {
      await tx.groupMembership.create({
        data: { groupId: group.id, userId: ownerUserId, roles: ["group_owner"] },
      });
    }

    const family = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "group_create",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      groupId: group.id,
      targetType: "group",
      targetId: group.id,
      outcome: "success",
      requestId,
      changeSummary: {
        name: group.name,
        description: group.description,
        ownerUserId,
        groupRevision: group.revision,
        authorizationRevision: family.authorizationRevision,
      },
    });

    return {
      groupId: group.id,
      familyId: group.familyId,
      name: group.name,
      description: group.description,
      ownerUserId,
      groupRevision: group.revision,
      authorizationRevision: family.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function updateGroup(params: {
  actor: User;
  familyId: string;
  groupId: string;
  input: UpdateGroupInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{
  groupId: string;
  name: string;
  description: string | null;
  groupRevision: number;
  authorizationRevision: number;
}> {
  const { actor, familyId, groupId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    const { family } = await authorizeGroupManager(tx, actor, familyId, groupId);
    const group = await loadGroupInFamily(tx, familyId, groupId);
    if (group.revision !== input.expectedGroupRevision) throw revisionConflictError();

    const updated = await tx.group.update({
      where: { id: group.id },
      data: {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.description === undefined ? {} : { description: input.description }),
        revision: { increment: 1 },
      },
    });

    await writeAuditEvent(tx, {
      action: "group_update",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      groupId: group.id,
      targetType: "group",
      targetId: group.id,
      outcome: "success",
      requestId,
      changeSummary: {
        nameBefore: group.name,
        nameAfter: updated.name,
        descriptionBefore: group.description,
        descriptionAfter: updated.description,
        groupRevisionBefore: group.revision,
        groupRevisionAfter: updated.revision,
      },
    });

    return {
      groupId: updated.id,
      name: updated.name,
      description: updated.description,
      groupRevision: updated.revision,
      authorizationRevision: family.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function deleteGroup(params: {
  actor: User;
  familyId: string;
  groupId: string;
  input: GroupRevisionInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{ authorizationRevision: number }> {
  const { actor, familyId, groupId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    await authorizeGroupManager(tx, actor, familyId, groupId);
    const group = await loadGroupInFamily(tx, familyId, groupId);
    if (group.revision !== input.expectedGroupRevision) throw revisionConflictError();

    try {
      await tx.group.delete({ where: { id: group.id } });
    } catch (error) {
      if (isForeignKeyConstraintError(error)) throw groupInUseError();
      throw error;
    }
    const family = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "group_delete",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      groupId: group.id,
      targetType: "group",
      targetId: group.id,
      outcome: "success",
      requestId,
      changeSummary: {
        name: group.name,
        groupRevision: group.revision,
        authorizationRevision: family.authorizationRevision,
      },
    });

    return { authorizationRevision: family.authorizationRevision };
  }, DB_TRANSACTION_OPTIONS);
}

export async function addGroupMembership(params: {
  actor: User;
  familyId: string;
  groupId: string;
  input: AddGroupMembershipInput;
  requestId: string;
  db: PrismaClient;
}): Promise<GroupMembershipView> {
  const { actor, familyId, groupId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    await authorizeGroupManager(tx, actor, familyId, groupId);
    const group = await loadGroupInFamily(tx, familyId, groupId);

    const targetMembership = await tx.membership.findUnique({
      where: { familyId_userId: { familyId, userId: input.userId } },
      include: { user: { select: { status: true } } },
    });
    if (!targetMembership || targetMembership.user.status !== "active") {
      throw notFoundOrNoAccessError();
    }

    const existing = await tx.groupMembership.findUnique({
      where: { groupId_userId: { groupId, userId: input.userId } },
    });
    if (existing) throw stateConflictError("ผู้ใช้นี้เป็นสมาชิกกลุ่มอยู่แล้ว");

    const roles = canonicalGroupRoles(input.roles ?? ["group_viewer"]);
    await tx.groupMembership.create({
      data: { groupId, userId: input.userId, roles },
    });

    const updatedGroup = await tx.group.update({
      where: { id: group.id },
      data: { revision: { increment: 1 } },
      select: { revision: true },
    });
    const family = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "group_membership_change",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      groupId,
      targetType: "user",
      targetId: input.userId,
      outcome: "success",
      requestId,
      changeSummary: {
        change: "added",
        roles,
        groupRevisionBefore: group.revision,
        groupRevisionAfter: updatedGroup.revision,
        authorizationRevisionAfter: family.authorizationRevision,
      },
    });

    return {
      groupId,
      userId: input.userId,
      roles,
      groupRevision: updatedGroup.revision,
      authorizationRevision: family.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function updateGroupMembershipRoles(params: {
  actor: User;
  familyId: string;
  groupId: string;
  targetUserId: string;
  input: UpdateGroupMembershipInput;
  requestId: string;
  db: PrismaClient;
}): Promise<GroupMembershipView> {
  const { actor, familyId, groupId, targetUserId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    await authorizeGroupManager(tx, actor, familyId, groupId);
    const group = await loadGroupInFamily(tx, familyId, groupId);
    if (group.revision !== input.expectedGroupRevision) throw revisionConflictError();

    const target = await tx.groupMembership.findUnique({
      where: { groupId_userId: { groupId, userId: targetUserId } },
    });
    if (!target) throw notFoundOrNoAccessError();

    const targetIsOwner = target.roles.includes("group_owner");
    if (!targetIsOwner && input.roles.length === 0) {
      throw validationFailedError([{ field: "roles", code: "REQUIRED" }]);
    }

    const before = canonicalGroupRoles(target.roles);
    const nextRoles = canonicalGroupRoles([
      ...(targetIsOwner ? (["group_owner"] as const) : []),
      ...input.roles,
    ]);
    if (before.length === nextRoles.length && before.every((role, i) => role === nextRoles[i])) {
      return {
        groupId,
        userId: targetUserId,
        roles: before,
        groupRevision: group.revision,
        authorizationRevision: await tx.family
          .findUniqueOrThrow({ where: { id: familyId }, select: { authorizationRevision: true } })
          .then((family) => family.authorizationRevision),
      };
    }

    await tx.groupMembership.update({ where: { id: target.id }, data: { roles: nextRoles } });
    const updatedGroup = await tx.group.update({
      where: { id: group.id },
      data: { revision: { increment: 1 } },
      select: { revision: true },
    });
    const family = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "group_membership_change",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      groupId,
      targetType: "user",
      targetId: targetUserId,
      outcome: "success",
      requestId,
      changeSummary: {
        change: "roles",
        rolesBefore: before,
        rolesAfter: nextRoles,
        groupRevisionBefore: group.revision,
        groupRevisionAfter: updatedGroup.revision,
        authorizationRevisionAfter: family.authorizationRevision,
      },
    });

    return {
      groupId,
      userId: targetUserId,
      roles: nextRoles,
      groupRevision: updatedGroup.revision,
      authorizationRevision: family.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function removeGroupMembership(params: {
  actor: User;
  familyId: string;
  groupId: string;
  targetUserId: string;
  input: GroupRevisionInput;
  requestId: string;
  db: PrismaClient;
}): Promise<GroupMutationResult> {
  const { actor, familyId, groupId, targetUserId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    await authorizeGroupManager(tx, actor, familyId, groupId);
    const group = await loadGroupInFamily(tx, familyId, groupId);
    if (group.revision !== input.expectedGroupRevision) throw revisionConflictError();

    const target = await tx.groupMembership.findUnique({
      where: { groupId_userId: { groupId, userId: targetUserId } },
    });
    if (!target) throw notFoundOrNoAccessError();
    if (target.roles.includes("group_owner")) throw lastGroupOwnerError();

    await tx.groupMembership.delete({ where: { id: target.id } });
    const updatedGroup = await tx.group.update({
      where: { id: group.id },
      data: { revision: { increment: 1 } },
      select: { revision: true },
    });
    const family = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "group_membership_change",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      groupId,
      targetType: "user",
      targetId: targetUserId,
      outcome: "success",
      requestId,
      changeSummary: {
        change: "removed",
        roles: canonicalGroupRoles(target.roles),
        groupRevisionBefore: group.revision,
        groupRevisionAfter: updatedGroup.revision,
        authorizationRevisionAfter: family.authorizationRevision,
      },
    });

    return {
      groupId,
      groupRevision: updatedGroup.revision,
      authorizationRevision: family.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function leaveGroup(params: {
  actor: User;
  familyId: string;
  groupId: string;
  input: GroupRevisionInput;
  requestId: string;
  db: PrismaClient;
}): Promise<GroupMutationResult> {
  const { actor, familyId, groupId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `family-auth:${familyId}`);
    await requireFamilyMemberOrSuperAdmin(tx, actor, familyId);
    const group = await loadGroupInFamily(tx, familyId, groupId);
    if (group.revision !== input.expectedGroupRevision) throw revisionConflictError();

    const membership = await tx.groupMembership.findUnique({
      where: { groupId_userId: { groupId, userId: actor.id } },
    });
    if (!membership) throw notFoundOrNoAccessError();
    if (membership.roles.includes("group_owner")) throw lastGroupOwnerError();

    await tx.groupMembership.delete({ where: { id: membership.id } });
    const updatedGroup = await tx.group.update({
      where: { id: group.id },
      data: { revision: { increment: 1 } },
      select: { revision: true },
    });
    const family = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "group_membership_change",
      actorUserId: actor.id,
      actorRoleSummary: "group_member",
      familyId,
      groupId,
      targetType: "user",
      targetId: actor.id,
      outcome: "success",
      requestId,
      changeSummary: {
        change: "left",
        roles: canonicalGroupRoles(membership.roles),
        groupRevisionBefore: group.revision,
        groupRevisionAfter: updatedGroup.revision,
        authorizationRevisionAfter: family.authorizationRevision,
      },
    });

    return {
      groupId,
      groupRevision: updatedGroup.revision,
      authorizationRevision: family.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function assignGroupOwner(params: {
  actor: User;
  familyId: string;
  groupId: string;
  input: AssignGroupOwnerInput;
  requestId: string;
  db: PrismaClient;
}): Promise<GroupMutationResult & { ownerUserId: string }> {
  const { actor, familyId, groupId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    await authorizeGroupManager(tx, actor, familyId, groupId);
    const group = await loadGroupInFamily(tx, familyId, groupId);
    if (group.revision !== input.expectedGroupRevision) throw revisionConflictError();

    const target = await tx.groupMembership.findUnique({
      where: { groupId_userId: { groupId, userId: input.userId } },
    });
    if (!target) throw validationFailedError([{ field: "userId", code: "NOT_GROUP_MEMBER" }]);

    const existingOwners = await tx.groupMembership.findMany({
      where: { groupId, roles: { has: "group_owner" }, userId: { not: input.userId } },
      select: { id: true, userId: true, roles: true },
    });
    if (existingOwners.length === 0 && target.roles.includes("group_owner")) {
      return {
        groupId,
        ownerUserId: input.userId,
        groupRevision: group.revision,
        authorizationRevision: await tx.family
          .findUniqueOrThrow({ where: { id: familyId }, select: { authorizationRevision: true } })
          .then((family) => family.authorizationRevision),
      };
    }

    for (const previous of existingOwners) {
      const remaining = previous.roles.filter((role) => role !== "group_owner");
      const nextRoles =
        remaining.length > 0 ? canonicalGroupRoles(remaining) : (["group_viewer"] as GroupRole[]);
      await tx.groupMembership.update({
        where: { id: previous.id },
        data: { roles: nextRoles },
      });
    }

    const targetRoles = canonicalGroupRoles(["group_owner", ...target.roles]);
    await tx.groupMembership.update({
      where: { id: target.id },
      data: { roles: targetRoles },
    });

    const updatedGroup = await tx.group.update({
      where: { id: group.id },
      data: { revision: { increment: 1 } },
      select: { revision: true },
    });
    const family = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "group_owner_change",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      groupId,
      targetType: "user",
      targetId: input.userId,
      outcome: "success",
      requestId,
      changeSummary: {
        previousOwnerUserIds: existingOwners.map((owner) => owner.userId),
        newOwnerUserId: input.userId,
        groupRevisionBefore: group.revision,
        groupRevisionAfter: updatedGroup.revision,
        authorizationRevisionAfter: family.authorizationRevision,
      },
    });

    return {
      groupId,
      ownerUserId: input.userId,
      groupRevision: updatedGroup.revision,
      authorizationRevision: family.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}
