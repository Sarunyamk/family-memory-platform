import { notFound } from "next/navigation";
import type { User } from "@/generated/prisma/client";
import {
  compareLifeBookCandidates,
  toLifeBookMemoryCard,
} from "@/domain/life-book/life-book-order";
import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api-error";
import { requireFamilyReadAccess } from "@/server/members/member-access";
import { generationForMember, loadActiveFamilyGraph } from "@/server/members/member-graph";
import { loadMediaStateMap, projectMemberProfile } from "@/server/members/member-projection";
import { resolveLifeBookMemories } from "@/server/members/life-book";
import type { LifeBookShelfBook } from "../types";
import { buildLifeBookMemoryView } from "../utils/build-life-book-memory-view";
import { buildMemberCardView } from "../utils/build-member-card-view";

export type LifeBookShelfPageData = {
  familyName: string;
  books: LifeBookShelfBook[];
};

/**
 * Loads every active Family member as one Life Book Shelf entry, together
 * with only the Life Book memories visible to the current viewer. Counts are
 * derived from the same visibility-filtered resolver as the Member profile.
 */
export async function loadLifeBookShelfPageData(params: {
  actor: User;
  familyId: string;
}): Promise<LifeBookShelfPageData> {
  const db = getPrisma();
  try {
    await requireFamilyReadAccess(db, params.actor, params.familyId);
    const family = await db.family.findUnique({
      where: { id: params.familyId },
      select: { name: true },
    });
    if (!family) notFound();

    const [members, graph] = await Promise.all([
      db.member.findMany({
        where: { familyId: params.familyId, deletedAt: null },
        orderBy: [{ nickname: "asc" }, { id: "asc" }],
      }),
      loadActiveFamilyGraph(db, params.familyId),
    ]);
    const mediaMap = await loadMediaStateMap(
      db,
      members.flatMap((member) => [member.portraitMediaId, member.cardImageMediaId]),
    );

    const books = await Promise.all(
      members.map(async (member): Promise<LifeBookShelfBook> => {
        const profile = projectMemberProfile({
          member,
          generation: generationForMember(graph, member.id),
          mediaMap,
        });
        const card = buildMemberCardView(profile);
        const candidates = await resolveLifeBookMemories({
          db,
          actor: params.actor,
          familyId: params.familyId,
          memberId: member.id,
        });
        const memories = [...candidates]
          .sort(compareLifeBookCandidates)
          .map(toLifeBookMemoryCard)
          .map(buildLifeBookMemoryView);
        return {
          memberId: profile.memberId,
          nickname: profile.nickname,
          alias: profile.alias,
          lifeStatus: profile.lifeStatus,
          lifeBookColor: profile.lifeBookColor,
          generationLabel: card.generationLabel,
          displayImage: card.displayImage,
          memories,
        };
      }),
    );

    return { familyName: family.name, books };
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
