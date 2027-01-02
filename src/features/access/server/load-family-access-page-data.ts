import type { User } from "@/generated/prisma/client";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { getPrisma } from "@/server/db/prisma";
import { listCapabilityOverrides } from "@/server/families/capability-overrides";
import { listFamilyCreationGrants } from "@/server/families/creation-grants";
import { isPlatformSuperAdmin } from "@/server/families/family-access";
import { listFamilyMemberships } from "@/server/families/memberships";
import { ApiError } from "@/server/http/api-error";
import { ACCESS_OVERRIDE_PAGE_SIZE } from "../constants/access-content";
import type {
  AccessCreationGrant,
  AccessGroupOption,
  AccessMember,
  CapabilityOverridePageInfo,
  CapabilityOverrideView,
} from "../types";

export type FamilyAccessPageData =
  | { canAccess: false }
  | {
      canAccess: true;
      isSuperAdmin: boolean;
      members: AccessMember[];
      overrides: CapabilityOverrideView[];
      pageInfo: CapabilityOverridePageInfo;
      authorizationRevision: number;
      groups: AccessGroupOption[];
      creationGrants: AccessCreationGrant[];
    };

/** Loads family memberships, capability overrides, grants, and group options for managers. */
export async function loadFamilyAccessPageData(params: {
  actor: User;
  familyId: string;
}): Promise<FamilyAccessPageData> {
  const { actor, familyId } = params;
  const db = getPrisma();
  try {
    const [membershipData, overrideData, groupRows, creationGrantData] = await Promise.all([
      listFamilyMemberships({ actor, familyId, db }),
      listCapabilityOverrides({
        actor,
        familyId,
        query: { limit: ACCESS_OVERRIDE_PAGE_SIZE },
        db,
      }),
      db.group.findMany({
        where: { familyId },
        select: {
          id: true,
          name: true,
          memberships: { select: { userId: true } },
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      }),
      listFamilyCreationGrants({ actor, familyId, db }),
    ]);
    const members: AccessMember[] = membershipData.members.map((member) => ({
      userId: member.userId,
      username: member.username,
      status: member.status,
      roles: member.roles,
      joinedAt: member.joinedAt,
    }));
    const groups: AccessGroupOption[] = groupRows.map((group) => ({
      groupId: group.id,
      name: group.name,
      memberUserIds: group.memberships.map((membership) => membership.userId),
    }));
    return {
      canAccess: true,
      isSuperAdmin: isPlatformSuperAdmin(actor),
      members,
      overrides: overrideData.overrides,
      pageInfo: overrideData.pageInfo,
      authorizationRevision: overrideData.authorizationRevision,
      groups,
      creationGrants: creationGrantData.grants,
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
