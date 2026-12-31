import type { User } from "@/generated/prisma/client";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { resolveInvitationStatus } from "@/lib/invitations/resolve-invitation-status";
import { getPrisma } from "@/server/db/prisma";
import { requireFamilyManager } from "@/server/families/family-access";
import { ApiError } from "@/server/http/api-error";
import type { FamilyInvitationView, FamilyUnlinkedMemberOption } from "../types";

export type FamilyInvitationsPageData =
  | { canAccess: false }
  | {
      canAccess: true;
      invitations: FamilyInvitationView[];
      members: FamilyUnlinkedMemberOption[];
    };

const FAMILY_INVITATIONS_LIMIT = 100;

/** Loads family-scoped invitation metadata for family owners/super admins. */
export async function loadFamilyInvitationsPageData(params: {
  actor: User;
  familyId: string;
}): Promise<FamilyInvitationsPageData> {
  const { actor, familyId } = params;
  const db = getPrisma();
  try {
    await requireFamilyManager(db, actor, familyId);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.code === API_ERROR_CODES.actionForbidden ||
        error.code === API_ERROR_CODES.notFoundOrNoAccess)
    ) {
      return { canAccess: false };
    }
    throw error;
  }
  const [invitationRows, memberRows] = await Promise.all([
    db.invitation.findMany({
      where: { familyId },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: FAMILY_INVITATIONS_LIMIT,
      select: {
        id: true,
        familyId: true,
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
    db.member.findMany({
      where: { familyId, deletedAt: null, ownerUserId: null },
      orderBy: [{ nickname: "asc" }, { id: "asc" }],
      select: { id: true, nickname: true },
    }),
  ]);
  const now = new Date();
  return {
    canAccess: true,
    invitations: invitationRows.map((row) => ({
      invitationId: row.id,
      familyId: row.familyId,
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
    })),
    members: memberRows.map((member) => ({
      memberId: member.id,
      nickname: member.nickname,
    })),
  };
}
