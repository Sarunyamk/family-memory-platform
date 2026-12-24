import { notFound } from "next/navigation";
import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api-error";
import { readLifeBook, type LifeBookResult } from "@/server/members/life-book";
import { readMemberRelatives } from "@/server/members/member-relatives";
import type { MemberRelativeApiGroup } from "../types";

export type MemberProfilePageData = {
  lifeBook: LifeBookResult;
  relatives: MemberRelativeApiGroup[];
};

export async function loadMemberProfilePageData(params: {
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<MemberProfilePageData> {
  const db = getPrisma();
  try {
    const [lifeBook, relatives] = await Promise.all([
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
    ]);
    return { lifeBook, relatives };
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
