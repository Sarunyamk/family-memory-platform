import { notFound } from "next/navigation";
import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api-error";
import { resolveProfileEditPermission } from "@/server/members/member-access";
import { readLifeBook, type LifeBookResult } from "@/server/members/life-book";
import { readMemberRelatives } from "@/server/members/member-relatives";
import type { MemberRelativeApiGroup } from "../types";

export type MemberProfilePageData = {
  lifeBook: LifeBookResult;
  relatives: MemberRelativeApiGroup[];
  canEditProfile: boolean;
  treeRevision: number;
};

export async function loadMemberProfilePageData(params: {
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<MemberProfilePageData> {
  const db = getPrisma();
  try {
    const [lifeBook, relatives, family] = await Promise.all([
      readLifeBook({
        db,
        actor: params.actor,
        familyId: params.familyId,
        memberId: params.memberId,
        query: {},
      }),
      readMemberRelatives({
        db,
        actor: params.actor,
        familyId: params.familyId,
        memberId: params.memberId,
      }),
      db.family.findUnique({
        where: { id: params.familyId },
        select: { treeRevision: true },
      }),
    ]);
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
    return {
      lifeBook,
      relatives,
      canEditProfile: permission !== null,
      treeRevision: family?.treeRevision ?? 1,
    };
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
