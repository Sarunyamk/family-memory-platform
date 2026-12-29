import { notFound } from "next/navigation";
import type { MemoryDetailView } from "@/domain/schemas/memory";
import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api-error";
import { getMemoryDetail } from "@/server/memories/memory-read";
import {
  resolveViewerTagActions,
  type ViewerMemoryTagActions,
} from "../utils/resolve-viewer-tag-actions";

export type MemoryDetailPageData = {
  detail: MemoryDetailView;
  tagMembers: Array<{ memberId: string; nickname: string }>;
  members: Array<{ memberId: string; nickname: string }>;
  groups: Array<{ groupId: string; name: string }>;
  viewerTagActions: ViewerMemoryTagActions;
  publishedMemoryCount: number;
  remembranceNames: string[];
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
    const [familyMembers, familyGroups, ownedMemberRows, publishedMemoryCount] = await Promise.all([
      db.member.findMany({
        where: { familyId, deletedAt: null },
        select: { id: true, nickname: true, lifeStatus: true },
        orderBy: [{ nickname: "asc" }, { id: "asc" }],
      }),
      db.group.findMany({
        where: { familyId },
        select: { id: true, name: true },
        orderBy: [{ name: "asc" }, { id: "asc" }],
      }),
      db.member.findMany({
        where: { familyId, deletedAt: null, ownerUserId: actor.id },
        select: { id: true, nickname: true },
        orderBy: [{ nickname: "asc" }, { id: "asc" }],
      }),
      db.memory.count({
        where: { familyId, status: { in: ["published", "archived"] } },
      }),
    ]);
    const members = familyMembers.map((member) => ({
      memberId: member.id,
      nickname: member.nickname,
    }));
    const ownedMembers = ownedMemberRows.map((member) => ({
      memberId: member.id,
      nickname: member.nickname,
    }));
    const ownedMemberIds = ownedMembers.map((member) => member.memberId);
    const guardRows =
      ownedMemberIds.length > 0
        ? await db.memoryTagGuard.findMany({
            where: { memoryId, memberId: { in: ownedMemberIds } },
            select: { memberId: true, selfUntaggedAt: true, reconsentedAt: true },
          })
        : [];
    return {
      detail,
      tagMembers: members.filter((member) => tagIds.has(member.memberId)),
      members,
      groups: familyGroups.map((group) => ({ groupId: group.id, name: group.name })),
      viewerTagActions: resolveViewerTagActions({
        ownedMembers,
        visibleTagMemberIds: [...tagIds],
        guards: guardRows,
      }),
      publishedMemoryCount,
      remembranceNames: familyMembers
        .filter((member) => tagIds.has(member.id) && member.lifeStatus === "deceased")
        .map((member) => member.nickname),
    };
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
