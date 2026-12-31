import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { isPlatformSuperAdmin } from "@/server/families/family-access";
import type {
  AdminFamilyOption,
  AdminInvitationView,
  AdminRecoveryStatus,
  AdminRecoveryView,
  AdminUserView,
} from "../types";
import { resolveInvitationStatus } from "@/lib/invitations/resolve-invitation-status";

export type AdminAccountsPageData =
  | { canAccess: false }
  | {
      canAccess: true;
      actorId: string;
      users: AdminUserView[];
      invitations: AdminInvitationView[];
      recoveries: AdminRecoveryView[];
      families: AdminFamilyOption[];
    };

const ADMIN_USERS_LIMIT = 100;
const ADMIN_INVITATIONS_LIMIT = 100;
const ADMIN_RECOVERIES_LIMIT = 100;

function resolveRecoveryStatus(
  row: { consumedAt: Date | null; revokedAt: Date | null; expiresAt: Date },
  now: Date,
): AdminRecoveryStatus {
  if (row.consumedAt) return "used";
  if (row.revokedAt) return "revoked";
  if (now.getTime() >= row.expiresAt.getTime()) return "expired";
  return "pending";
}

/** Loads account/invitation/recovery metadata for platform Super Admins only. */
export async function loadAdminAccountsPageData(params: {
  actor: User;
}): Promise<AdminAccountsPageData> {
  if (!isPlatformSuperAdmin(params.actor)) return { canAccess: false };
  const db = getPrisma();
  const [userRows, invitationRows, recoveryRows, familyRows] = await Promise.all([
    db.user.findMany({
      orderBy: [{ username: "asc" }, { id: "asc" }],
      take: ADMIN_USERS_LIMIT,
      select: {
        id: true,
        username: true,
        status: true,
        platformRole: true,
        accountRevision: true,
        accounts: {
          where: { providerId: "credential", password: { not: null } },
          select: { id: true },
          take: 1,
        },
        memberships: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            roles: true,
            family: { select: { id: true, name: true } },
          },
        },
      },
    }),
    db.invitation.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: ADMIN_INVITATIONS_LIMIT,
      select: {
        id: true,
        familyId: true,
        family: { select: { name: true } },
        targetUserId: true,
        targetUser: { select: { username: true } },
        memberId: true,
        member: { select: { nickname: true } },
        roles: true,
        status: true,
        expiresAt: true,
        createdAt: true,
      },
    }),
    db.recoveryToken.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: ADMIN_RECOVERIES_LIMIT,
      select: {
        id: true,
        userId: true,
        user: { select: { username: true } },
        consumedAt: true,
        revokedAt: true,
        expiresAt: true,
        createdAt: true,
      },
    }),
    db.family.findMany({
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
        members: {
          where: { deletedAt: null },
          orderBy: [{ nickname: "asc" }, { id: "asc" }],
          select: { id: true, nickname: true, ownerUserId: true },
        },
      },
    }),
  ]);
  const now = new Date();
  const users: AdminUserView[] = userRows.map((row) => ({
    userId: row.id,
    username: row.username ?? row.id,
    status: row.status === "active" ? "active" : "inactive",
    platformRole: row.platformRole === "platform_super_admin" ? "platform_super_admin" : null,
    accountRevision: row.accountRevision,
    hasCredential: row.accounts.length > 0,
    memberships: row.memberships.map((membership) => ({
      familyId: membership.family.id,
      familyName: membership.family.name,
      roles: membership.roles as string[],
    })),
  }));
  const invitations: AdminInvitationView[] = invitationRows.map((row) => ({
    invitationId: row.id,
    familyId: row.familyId,
    familyName: row.family.name,
    targetUserId: row.targetUserId ?? "",
    targetUsername: row.targetUser?.username ?? row.targetUserId ?? "ไม่ระบุ",
    memberId: row.memberId,
    memberNickname: row.member?.nickname ?? null,
    roles: row.roles as string[],
    status: resolveInvitationStatus(
      { status: row.status, expiresAt: row.expiresAt.toISOString() },
      now,
    ),
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  }));
  const recoveries: AdminRecoveryView[] = recoveryRows.map((row) => ({
    recoveryId: row.id,
    userId: row.userId,
    username: row.user.username ?? row.userId,
    status: resolveRecoveryStatus(row, now),
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  }));
  const families: AdminFamilyOption[] = familyRows.map((family) => ({
    familyId: family.id,
    name: family.name,
    members: family.members.map((member) => ({
      memberId: member.id,
      nickname: member.nickname,
      ownerUserId: member.ownerUserId,
    })),
  }));
  return { canAccess: true, actorId: params.actor.id, users, invitations, recoveries, families };
}
