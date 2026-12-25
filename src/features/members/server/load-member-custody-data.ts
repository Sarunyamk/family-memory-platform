import type { Member, PrismaClient, User } from "@/generated/prisma/client";
import { ApiError } from "@/server/http/api-error";
import { isPlatformSuperAdmin } from "@/server/families/family-access";
import { listProfileHelpers } from "@/server/members/member-helpers";
import type { MemberCustodyData, MemberCustodyUser, MemberHelperView } from "../types";
import { formatCustodyUserFallback } from "../utils/member-custody-form";

export type MemberCustodyMemberRow = Pick<Member, "id" | "ownerUserId" | "custodianUserId">;

/**
 * Loads profile helper/custodian data only for actors the existing helpers API
 * allows to list (Super Admin, profile owner, pre-owner custodian, or helper).
 * Returns null for everyone else so no account/helper metadata reaches the UI.
 */
export async function loadMemberCustodyData(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  member: MemberCustodyMemberRow;
}): Promise<MemberCustodyData | null> {
  const { db, actor, familyId, member } = params;
  let helperList;
  try {
    helperList = await listProfileHelpers({ db, actor, familyId, memberId: member.id });
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) return null;
    throw error;
  }

  const isSuperAdmin = isPlatformSuperAdmin(actor);
  const isOwner = member.ownerUserId !== null && member.ownerUserId === actor.id;
  const isCustodian = member.ownerUserId === null && member.custodianUserId === actor.id;
  const canManageHelpers = isSuperAdmin || isOwner || isCustodian;
  const canConfirmHelpers = member.ownerUserId !== null && (isSuperAdmin || isOwner);
  const canManageCustodian = isSuperAdmin;
  const canPickUsers = canManageHelpers || canManageCustodian;

  const [memberships, linkedMembers] = await Promise.all([
    db.membership.findMany({
      where: { familyId },
      include: { user: { select: { id: true, username: true, status: true } } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    db.member.findMany({
      where: { familyId, deletedAt: null, ownerUserId: { not: null } },
      select: { ownerUserId: true, nickname: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
  ]);

  const nicknameByUserId = new Map<string, string>();
  for (const linked of linkedMembers) {
    if (linked.ownerUserId && !nicknameByUserId.has(linked.ownerUserId)) {
      nicknameByUserId.set(linked.ownerUserId, linked.nickname);
    }
  }
  const membershipByUserId = new Map(memberships.map((row) => [row.userId, row]));
  function displayNameFor(userId: string, username: string | null): string {
    return nicknameByUserId.get(userId) ?? username ?? formatCustodyUserFallback(userId);
  }

  const helpers: MemberHelperView[] = helperList.helpers.map((helper) => ({
    userId: helper.userId,
    username: helper.username,
    displayName: displayNameFor(helper.userId, helper.username),
    status: helper.status,
    confirmedAt: helper.confirmedAt,
    userStatus: helper.userStatus,
  }));

  const familyUsers: MemberCustodyUser[] = [];
  if (canPickUsers) {
    for (const membership of memberships) {
      if (membership.user.status !== "active") continue;
      if (member.ownerUserId && membership.userId === member.ownerUserId) continue;
      if (
        !member.ownerUserId &&
        member.custodianUserId &&
        membership.userId === member.custodianUserId
      ) {
        continue;
      }
      familyUsers.push({
        userId: membership.userId,
        username: membership.user.username,
        displayName: displayNameFor(membership.userId, membership.user.username),
      });
    }
    familyUsers.sort(
      (a, b) =>
        a.displayName.localeCompare(b.displayName, "th") || a.userId.localeCompare(b.userId),
    );
  }

  let custodian: MemberCustodyUser | null = null;
  if (canManageCustodian && member.custodianUserId) {
    const membership = membershipByUserId.get(member.custodianUserId);
    custodian = {
      userId: member.custodianUserId,
      username: membership?.user.username ?? null,
      displayName: displayNameFor(member.custodianUserId, membership?.user.username ?? null),
    };
  }

  return {
    custodyRevision: helperList.custodyRevision,
    ownerLinked: helperList.ownerLinked,
    canManageHelpers,
    canConfirmHelpers,
    canManageCustodian,
    helpers,
    familyUsers,
    custodian,
  };
}
