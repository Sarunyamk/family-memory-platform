import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { isPlatformSuperAdmin } from "@/server/families/family-access";
import { evaluateMemberCapabilitiesInFamily } from "@/server/families/evaluate-member-capabilities";
import { listGroups } from "@/server/families/groups";
import type { GroupSummaryView } from "../types";

export type FamilyGroupsPageData = {
  canCreate: boolean;
  groups: GroupSummaryView[];
};

/** Lists family groups with server-evaluated family/group management rights. */
export async function loadFamilyGroupsPageData(params: {
  actor: User;
  familyId: string;
}): Promise<FamilyGroupsPageData> {
  const db = getPrisma();
  const data = await listGroups({ actor: params.actor, familyId: params.familyId, db });
  const superAdmin = isPlatformSuperAdmin(params.actor);
  const familyCapabilities = superAdmin
    ? null
    : await evaluateMemberCapabilitiesInFamily({
        db,
        familyId: params.familyId,
        userId: params.actor.id,
      });
  const canCreate = superAdmin || Boolean(familyCapabilities?.capabilities["group.manage"]);
  const groups = await Promise.all(
    data.groups.map(async (group): Promise<GroupSummaryView> => {
      const canManage =
        superAdmin ||
        (
          await evaluateMemberCapabilitiesInFamily({
            db,
            familyId: params.familyId,
            userId: params.actor.id,
            groupId: group.groupId,
          })
        ).capabilities["group.manage"];
      return { ...group, canManage };
    }),
  );
  return { canCreate, groups };
}
