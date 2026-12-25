import { notFound } from "next/navigation";
import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api-error";
import { resolveProfileEditPermission } from "@/server/members/member-access";
import { getMember } from "@/server/members/members";
import type { MemberProfileView } from "@/server/members/member-projection";

export type MemberEditPageData = {
  member: MemberProfileView;
  canEditProfile: boolean;
};

/**
 * Loads the current member profile plus profile-edit permission for the edit
 * page. Missing members and unauthorized reads collapse to the generic 404.
 */
export async function loadMemberEditPageData(params: {
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<MemberEditPageData> {
  const db = getPrisma();
  try {
    const member = await getMember({
      db,
      actor: params.actor,
      familyId: params.familyId,
      memberId: params.memberId,
    });
    const memberRow = await db.member.findFirst({
      where: { id: params.memberId, familyId: params.familyId, deletedAt: null },
    });
    const permission = memberRow
      ? await resolveProfileEditPermission({
          db,
          actor: params.actor,
          familyId: params.familyId,
          member: memberRow,
        })
      : null;
    return { member, canEditProfile: permission !== null };
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
