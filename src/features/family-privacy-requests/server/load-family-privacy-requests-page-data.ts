import type { User } from "@/generated/prisma/client";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { getPrisma } from "@/server/db/prisma";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import { ApiError } from "@/server/http/api-error";
import { resolveFamilyPrivacyRole } from "@/server/privacy/privacy-request-family";
import { toPrivacyRequestView } from "@/server/privacy/privacy-requests";
import type { FamilyPrivacyMemberOption, FamilyPrivacyRequestView } from "../types";

export type FamilyPrivacyRequestsPageData =
  | { canAccess: false }
  | {
      canAccess: true;
      requests: FamilyPrivacyRequestView[];
      members: FamilyPrivacyMemberOption[];
    };

/**
 * Loads family-scoped Member-without-User privacy requests and unlinked member
 * options for current Family Owner/Editor helpers only.
 */
export async function loadFamilyPrivacyRequestsPageData(params: {
  actor: User;
  familyId: string;
}): Promise<FamilyPrivacyRequestsPageData> {
  const { actor, familyId } = params;
  const db = getPrisma();
  try {
    const access = await requireActiveFamilyMembership(db, actor, familyId);
    if (!resolveFamilyPrivacyRole(access.membership.roles)) return { canAccess: false };
    const [rows, memberRows] = await Promise.all([
      db.privacyRequest.findMany({
        where: { familyId, requesterKind: "member_without_user", channel: "in_app_family" },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      }),
      db.member.findMany({
        where: { familyId, deletedAt: null, ownerUserId: null },
        orderBy: [{ nickname: "asc" }, { id: "asc" }],
        select: { id: true, nickname: true },
      }),
    ]);
    return {
      canAccess: true,
      requests: rows.map((row) => toPrivacyRequestView(row)),
      members: memberRows.map((member) => ({
        memberId: member.id,
        nickname: member.nickname,
      })),
    };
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
}
