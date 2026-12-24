import { notFound } from "next/navigation";
import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api-error";
import { listMemberGenerationOptions, listMembers } from "@/server/members/members";
import type { MemberListResponseData } from "../types";

export type MemberListPageData = {
  list: MemberListResponseData;
  generations: number[];
};

export async function loadMemberListPageData(params: {
  actor: User;
  familyId: string;
}): Promise<MemberListPageData> {
  const db = getPrisma();
  try {
    const [list, generations] = await Promise.all([
      listMembers({ db, actor: params.actor, familyId: params.familyId, query: {} }),
      listMemberGenerationOptions({
        db,
        actor: params.actor,
        familyId: params.familyId,
      }),
    ]);
    return { list, generations };
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
