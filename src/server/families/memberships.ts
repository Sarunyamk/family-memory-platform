import type { FamilyRole, Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { FAMILY_ROLES, type InvitableFamilyRole } from "@/domain/constants/family-roles";
import type {
  OwnerMutationInput,
  RemoveMembershipInput,
  UpdateMembershipRolesInput,
} from "@/domain/schemas/family";
import { fromPrismaCapability } from "@/server/auth/prisma-capabilities";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  forbiddenError,
  lastFamilyMembershipError,
  lastFamilyOwnerError,
  notFoundOrNoAccessError,
  revisionConflictError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { isPlatformSuperAdmin, requireFamilyManager, userIsActivated } from "./family-access";

function canonicalRoleList(roles: readonly string[]): FamilyRole[] {
  const set = new Set(roles);
  return FAMILY_ROLES.filter((role) => set.has(role));
}

function rolesEqual(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((role, index) => role === b[index]);
}

function actorRoleSummary(actor: User): string {
  return isPlatformSuperAdmin(actor) ? "platform_super_admin" : "family_owner";
}

async function lockFamilyAndRequireManager(
  tx: Prisma.TransactionClient,
  actor: User,
  familyId: string,
): Promise<Awaited<ReturnType<typeof requireFamilyManager>>> {
  await acquireTransactionAdvisoryLock(tx, `family-auth:${familyId}`);
  return requireFamilyManager(tx, actor, familyId);
}

export type FamilyMembershipListItem = {
  userId: string;
  username: string | null;
  status: string;
  roles: FamilyRole[];
  joinedAt: string;
  overrides?: Array<{
    overrideId: string;
    capability: string;
    scope: "family" | "group";
    groupId: string | null;
    effect: "allow" | "deny";
  }>;
};

export async function listFamilyMemberships(params: {
  actor: User;
  familyId: string;
  db: PrismaClient;
}): Promise<{ members: FamilyMembershipListItem[]; authorizationRevision: number }> {
  const { actor, familyId, db } = params;
  const { family, isSuperAdmin } = await requireFamilyManager(db, actor, familyId);

  const memberships = await db.membership.findMany({
    where: { familyId },
    include: {
      user: { select: { id: true, username: true, status: true } },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  const overrides = await db.capabilityOverride.findMany({
    where: { familyId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const overridesByUser = new Map<string, typeof overrides>();
  for (const override of overrides) {
    const list = overridesByUser.get(override.userId) ?? [];
    list.push(override);
    overridesByUser.set(override.userId, list);
  }

  const members = memberships.map((membership) => {
    const targetIsOwner = membership.roles.includes("family_owner");
    const canSeeOverrides = isSuperAdmin || !targetIsOwner;
    const item: FamilyMembershipListItem = {
      userId: membership.userId,
      username: membership.user.username,
      status: membership.user.status,
      roles: canonicalRoleList(membership.roles),
      joinedAt: membership.createdAt.toISOString(),
    };
    if (canSeeOverrides) {
      item.overrides = (overridesByUser.get(membership.userId) ?? []).map((override) => ({
        overrideId: override.id,
        capability: fromPrismaCapability(override.capability),
        scope: override.scope,
        groupId: override.groupId,
        effect: override.effect,
      }));
    }
    return item;
  });

  return { members, authorizationRevision: family.authorizationRevision };
}

export async function updateMembershipRoles(params: {
  actor: User;
  familyId: string;
  targetUserId: string;
  input: UpdateMembershipRolesInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{ userId: string; roles: FamilyRole[]; authorizationRevision: number }> {
  const { actor, familyId, targetUserId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    const { family } = await lockFamilyAndRequireManager(tx, actor, familyId);
    if (family.authorizationRevision !== input.expectedAuthorizationRevision) {
      throw revisionConflictError();
    }

    const target = await tx.membership.findUnique({
      where: { familyId_userId: { familyId, userId: targetUserId } },
    });
    if (!target) throw notFoundOrNoAccessError();

    const targetIsOwner = target.roles.includes("family_owner");
    if (!targetIsOwner && input.roles.length === 0) {
      throw validationFailedError([{ field: "roles", code: "REQUIRED" }]);
    }

    const nextRoles = canonicalRoleList([
      ...(targetIsOwner ? (["family_owner"] as const) : []),
      ...(input.roles as InvitableFamilyRole[]),
    ]);
    const before = canonicalRoleList(target.roles);
    if (rolesEqual(before, nextRoles)) {
      return {
        userId: targetUserId,
        roles: before,
        authorizationRevision: family.authorizationRevision,
      };
    }

    await tx.membership.update({
      where: { id: target.id },
      data: { roles: nextRoles },
    });
    const updatedFamily = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "role_change",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      targetType: "user",
      targetId: targetUserId,
      outcome: "success",
      requestId,
      changeSummary: {
        rolesBefore: before,
        rolesAfter: nextRoles,
        authorizationRevisionBefore: family.authorizationRevision,
        authorizationRevisionAfter: updatedFamily.authorizationRevision,
      },
    });

    return {
      userId: targetUserId,
      roles: nextRoles,
      authorizationRevision: updatedFamily.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function removeFamilyMembership(params: {
  actor: User;
  familyId: string;
  targetUserId: string;
  input: RemoveMembershipInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{ authorizationRevision: number }> {
  const { actor, familyId, targetUserId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    const { family } = await lockFamilyAndRequireManager(tx, actor, familyId);
    if (family.authorizationRevision !== input.expectedAuthorizationRevision) {
      throw revisionConflictError();
    }
    if (targetUserId === actor.id) throw forbiddenError();

    const target = await tx.membership.findUnique({
      where: { familyId_userId: { familyId, userId: targetUserId } },
    });
    if (!target) throw notFoundOrNoAccessError();

    if (target.roles.includes("family_owner")) {
      const ownerCount = await tx.membership.count({
        where: { familyId, roles: { has: "family_owner" } },
      });
      if (ownerCount <= 1) throw lastFamilyOwnerError();
    }

    const { user, activated } = await userIsActivated(tx, targetUserId);
    if (user && user.status === "active" && activated) {
      const familyCount = await tx.membership.count({ where: { userId: targetUserId } });
      if (familyCount <= 1) throw lastFamilyMembershipError();
    }

    const groups = await tx.group.findMany({ where: { familyId }, select: { id: true } });
    const groupIds = groups.map((group) => group.id);
    const groupMembershipRemoved =
      groupIds.length === 0
        ? 0
        : (
            await tx.groupMembership.deleteMany({
              where: { userId: targetUserId, groupId: { in: groupIds } },
            })
          ).count;

    const overrides = await tx.capabilityOverride.findMany({
      where: { familyId, userId: targetUserId },
    });
    const nextRevision = family.authorizationRevision + 1;

    for (const override of overrides) {
      await writeAuditEvent(tx, {
        action: "capability_override",
        actorUserId: actor.id,
        actorRoleSummary: actorRoleSummary(actor),
        familyId,
        groupId: override.groupId,
        targetType: "user",
        targetId: targetUserId,
        outcome: "success",
        reason: "membership_removed",
        requestId,
        changeSummary: {
          capability: fromPrismaCapability(override.capability),
          scope: override.scope,
          groupId: override.groupId,
          previousEffect: override.effect,
          newEffect: null,
          authorizationRevisionBefore: family.authorizationRevision,
          authorizationRevisionAfter: nextRevision,
        },
      });
    }
    const overridesRemoved =
      overrides.length === 0
        ? 0
        : (await tx.capabilityOverride.deleteMany({ where: { familyId, userId: targetUserId } }))
            .count;
    const profileHelpersRemoved = (
      await tx.profileHelper.deleteMany({
        where: { userId: targetUserId, member: { familyId } },
      })
    ).count;

    await tx.membership.delete({ where: { id: target.id } });
    const updatedFamily = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "membership_remove",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      targetType: "user",
      targetId: targetUserId,
      outcome: "success",
      requestId,
      changeSummary: {
        roles: canonicalRoleList(target.roles),
        groupMembershipsRemoved: groupMembershipRemoved,
        capabilityOverridesRemoved: overridesRemoved,
        profileHelpersRemoved,
        authorizationRevisionBefore: family.authorizationRevision,
        authorizationRevisionAfter: updatedFamily.authorizationRevision,
      },
    });

    return { authorizationRevision: updatedFamily.authorizationRevision };
  }, DB_TRANSACTION_OPTIONS);
}

export async function addFamilyOwner(params: {
  actor: User;
  familyId: string;
  targetUserId: string;
  input: OwnerMutationInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{ userId: string; roles: FamilyRole[]; authorizationRevision: number }> {
  const { actor, familyId, targetUserId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    const { family } = await lockFamilyAndRequireManager(tx, actor, familyId);
    if (family.authorizationRevision !== input.expectedAuthorizationRevision) {
      throw revisionConflictError();
    }

    const target = await tx.membership.findUnique({
      where: { familyId_userId: { familyId, userId: targetUserId } },
    });
    if (!target) throw notFoundOrNoAccessError();
    if (target.roles.includes("family_owner")) {
      throw stateConflictError("ผู้ใช้นี้เป็นเจ้าของครอบครัวอยู่แล้ว");
    }

    const before = canonicalRoleList(target.roles);
    const nextRoles = canonicalRoleList(["family_owner", ...target.roles]);
    await tx.membership.update({
      where: { id: target.id },
      data: { roles: nextRoles },
    });
    const updatedFamily = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "family_owner_add",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      targetType: "user",
      targetId: targetUserId,
      outcome: "success",
      requestId,
      changeSummary: {
        rolesBefore: before,
        rolesAfter: nextRoles,
        authorizationRevisionBefore: family.authorizationRevision,
        authorizationRevisionAfter: updatedFamily.authorizationRevision,
      },
    });

    return {
      userId: targetUserId,
      roles: nextRoles,
      authorizationRevision: updatedFamily.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function removeFamilyOwner(params: {
  actor: User;
  familyId: string;
  targetUserId: string;
  input: OwnerMutationInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{ userId: string; roles: FamilyRole[]; authorizationRevision: number }> {
  const { actor, familyId, targetUserId, input, requestId, db } = params;

  return db.$transaction(async (tx) => {
    const { family } = await lockFamilyAndRequireManager(tx, actor, familyId);
    if (family.authorizationRevision !== input.expectedAuthorizationRevision) {
      throw revisionConflictError();
    }

    const target = await tx.membership.findUnique({
      where: { familyId_userId: { familyId, userId: targetUserId } },
    });
    if (!target) throw notFoundOrNoAccessError();
    if (!target.roles.includes("family_owner")) {
      throw stateConflictError("ผู้ใช้นี้ไม่ได้เป็นเจ้าของครอบครัว");
    }

    const ownerCount = await tx.membership.count({
      where: { familyId, roles: { has: "family_owner" } },
    });
    if (ownerCount <= 1) throw lastFamilyOwnerError();

    const before = canonicalRoleList(target.roles);
    const remaining = target.roles.filter((role) => role !== "family_owner");
    const nextRoles =
      remaining.length > 0 ? canonicalRoleList(remaining) : (["family_viewer"] as FamilyRole[]);

    await tx.membership.update({
      where: { id: target.id },
      data: { roles: nextRoles },
    });
    const updatedFamily = await tx.family.update({
      where: { id: familyId },
      data: { authorizationRevision: { increment: 1 } },
      select: { authorizationRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "family_owner_remove",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      familyId,
      targetType: "user",
      targetId: targetUserId,
      outcome: "success",
      requestId,
      changeSummary: {
        rolesBefore: before,
        rolesAfter: nextRoles,
        authorizationRevisionBefore: family.authorizationRevision,
        authorizationRevisionAfter: updatedFamily.authorizationRevision,
      },
    });

    return {
      userId: targetUserId,
      roles: nextRoles,
      authorizationRevision: updatedFamily.authorizationRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}
