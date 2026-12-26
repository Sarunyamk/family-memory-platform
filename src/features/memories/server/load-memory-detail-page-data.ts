import { notFound } from "next/navigation";
import type { MemoryDetailView } from "@/domain/schemas/memory";
import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api-error";
import { getMemoryDetail } from "@/server/memories/memory-read";

export type MemoryDetailPageData = {
  detail: MemoryDetailView;
  tagMembers: Array<{ memberId: string; nickname: string }>;
  members: Array<{ memberId: string; nickname: string }>;
};

/** Server initial data for a single Memory detail page. */
export async function loadMemoryDetailPageData(params: {
  actor: Parameters<typeof getMemoryDetail>[0]["actor"];
  familyId: string;
  memoryId: string;
}): Promise<MemoryDetailPageData> {
  const { actor, familyId, memoryId } = params;
  const db = getPrisma();
  try {
    const detail = await getMemoryDetail({ db, actor, familyId, memoryId });
    const tagIds = new Set(
      (detail.published?.tagMemberIds ?? detail.draft?.tagMemberIds ?? []).filter(Boolean),
    );
    const familyMembers = await db.member.findMany({
      where: { familyId, deletedAt: null },
      select: { id: true, nickname: true },
      orderBy: [{ nickname: "asc" }, { id: "asc" }],
    });
    const members = familyMembers.map((member) => ({
      memberId: member.id,
      nickname: member.nickname,
    }));
    return {
      detail,
      tagMembers: members.filter((member) => tagIds.has(member.memberId)),
      members,
    };
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
