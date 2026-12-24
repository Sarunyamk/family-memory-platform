import type { Family, Member, Membership, Prisma, User } from "@/generated/prisma/client";
import { isUuid } from "@/lib/validation/is-uuid";
import { forbiddenError, notFoundOrNoAccessError } from "@/server/http/api-errors";
import {
  actorHasCapability,
  evaluateMemberCapabilitiesInFamily,
} from "@/server/families/evaluate-member-capabilities";
import {
  isPlatformSuperAdmin,
  requireActiveFamilyMembership,
  requireFamilyMemberOrSuperAdmin,
  type DbClient,
} from "@/server/families/family-access";

export type FamilyAccessContext = {
  family: Family;
  membership: Membership | null;
  isSuperAdmin: boolean;
};

export type MemberContext = {
  member: Member;
  membership: Membership;
  actor: User;
  family: Family;
};

export function memberActorRoleSummary(
  actor: Pick<User, "platformRole">,
  roles?: readonly string[],
): string {
  if (actor.platformRole === "platform_super_admin") return "platform_super_admin";
  return roles?.[0] ?? "user";
}

export async function requireFamilyReadAccess(
  db: DbClient,
  actor: User,
  familyId: string,
): Promise<FamilyAccessContext> {
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  return requireFamilyMemberOrSuperAdmin(db, actor, familyId);
}

export async function requireGraphManagerAccess(
  db: DbClient,
  actor: User,
  familyId: string,
): Promise<FamilyAccessContext> {
  const context = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  if (context.isSuperAdmin) return context;
  if (!context.membership) throw notFoundOrNoAccessError();
  const allowed = await actorHasCapability({
    db,
    familyId,
    userId: actor.id,
    capability: "graph.manage",
  });
  if (!allowed) throw forbiddenError();
  return context;
}

export async function assertGraphManagerReplayAccess(params: {
  db: DbClient;
  actor: User;
  familyId: string;
}): Promise<void> {
  await requireGraphManagerAccess(params.db, params.actor, params.familyId);
}

export async function requireFreshSuperAdminInTransaction(
  tx: Prisma.TransactionClient,
  actor: User,
): Promise<User> {
  const fresh = await tx.user.findUnique({ where: { id: actor.id } });
  if (!fresh || fresh.status !== "active" || !isPlatformSuperAdmin(fresh)) {
    throw forbiddenError();
  }
  return fresh;
}

export async function requireActiveMemberContext(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  memberId: string;
  allowDeleted?: boolean;
}): Promise<{ context: MemberContext; member: Member; membership: Membership }> {
  const { db, actor, familyId, memberId, allowDeleted = false } = params;
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const member = await db.member.findFirst({
    where: {
      id: memberId,
      familyId,
      ...(allowDeleted ? {} : { deletedAt: null }),
    },
  });
  if (!member) throw notFoundOrNoAccessError();
  return {
    context: { member, membership: access.membership, actor: access.actor, family: access.family },
    member,
    membership: access.membership,
  };
}

export type ProfileEditRole = "owner" | "custodian" | "helper";

export type ProfileEditPermission = {
  role: ProfileEditRole;
  member: Member;
  membership: Membership;
  actor: User;
  family: Family;
};

/**
 * Profile edits are granted only by current profile ownership/custody/helper
 * records, never by Family Owner/Editor or platform Super Admin roles alone.
 */
export async function resolveProfileEditPermission(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  member: Member;
}): Promise<ProfileEditPermission | null> {
  const { db, actor, familyId, member } = params;
  if (member.familyId !== familyId || member.deletedAt) return null;
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const actorId = access.actor.id;
  if (member.ownerUserId === actorId) {
    return {
      role: "owner",
      member,
      membership: access.membership,
      actor: access.actor,
      family: access.family,
    };
  }
  if (!member.ownerUserId && member.custodianUserId === actorId) {
    return {
      role: "custodian",
      member,
      membership: access.membership,
      actor: access.actor,
      family: access.family,
    };
  }
  const helper = await db.profileHelper.findUnique({
    where: { memberId_userId: { memberId: member.id, userId: actorId } },
  });
  if (helper && helper.status === "active") {
    return {
      role: "helper",
      member,
      membership: access.membership,
      actor: access.actor,
      family: access.family,
    };
  }
  return null;
}

export async function requireProfileEditPermission(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  member: Member;
}): Promise<ProfileEditPermission> {
  const permission = await resolveProfileEditPermission(params);
  if (!permission) throw forbiddenError();
  return permission;
}

export type ProfileHelperManagerPermission = {
  role: "super_admin" | "owner" | "custodian";
  member: Member;
  actor: User;
  family: Family;
  membership: Membership | null;
};

export async function requireProfileHelperManager(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  member: Member;
}): Promise<ProfileHelperManagerPermission> {
  const { db, actor, familyId, member } = params;
  const access = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  if (access.isSuperAdmin) {
    return {
      role: "super_admin",
      member,
      actor,
      family: access.family,
      membership: access.membership,
    };
  }
  if (!access.membership) throw notFoundOrNoAccessError();
  if (member.ownerUserId && member.ownerUserId === actor.id) {
    return {
      role: "owner",
      member,
      actor,
      family: access.family,
      membership: access.membership,
    };
  }
  if (!member.ownerUserId && member.custodianUserId === actor.id) {
    return {
      role: "custodian",
      member,
      actor,
      family: access.family,
      membership: access.membership,
    };
  }
  throw forbiddenError();
}

export type MemberRestoreRole = "super_admin" | "family_owner" | "owner";

export async function resolveMemberRestoreRole(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  member: Member;
}): Promise<MemberRestoreRole | null> {
  const { db, actor, familyId, member } = params;
  const access = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  if (access.isSuperAdmin) return "super_admin";
  if (!access.membership) throw notFoundOrNoAccessError();
  if (access.membership.roles.includes("family_owner")) return "family_owner";
  if (member.ownerUserId && member.ownerUserId === actor.id) return "owner";
  return null;
}

export async function requireRelationshipRestoreAccess(params: {
  db: DbClient;
  actor: User;
  familyId: string;
}): Promise<FamilyAccessContext> {
  const access = await requireFamilyMemberOrSuperAdmin(params.db, params.actor, params.familyId);
  if (access.isSuperAdmin) return access;
  if (!access.membership) throw notFoundOrNoAccessError();
  if (!access.membership.roles.includes("family_owner")) throw forbiddenError();
  return access;
}

export async function requireFamilyTreeRootAccess(
  db: DbClient,
  actor: User,
  familyId: string,
): Promise<FamilyAccessContext> {
  const access = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  if (!access.membership) throw forbiddenError();
  if (!access.membership.roles.includes("family_owner")) throw forbiddenError();
  if (access.isSuperAdmin) return access;
  const allowed = await actorHasCapability({
    db,
    familyId,
    userId: actor.id,
    capability: "tree.root.manage",
  });
  if (!allowed) throw forbiddenError();
  return access;
}

export async function requireGroupTreeRootAccess(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  groupId: string;
}): Promise<{ access: FamilyAccessContext; groupId: string }> {
  const { db, actor, familyId, groupId } = params;
  if (!isUuid(groupId)) throw notFoundOrNoAccessError();
  const group = await db.group.findFirst({
    where: { id: groupId, familyId },
    select: { id: true },
  });
  if (!group) throw notFoundOrNoAccessError();
  const access = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  if (!access.membership) throw forbiddenError();
  const capabilities = await evaluateMemberCapabilitiesInFamily({
    db,
    familyId,
    userId: actor.id,
    groupId,
  });
  if (!capabilities.capabilities["tree.root.manage"]) throw forbiddenError();
  return { access, groupId };
}
