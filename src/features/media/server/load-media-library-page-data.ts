import { getPrisma } from "@/server/db/prisma";
import { listFamilyMedia, type MediaLibraryListResult } from "@/server/media/media-library";
import { MEDIA_LIBRARY_PAGE_SIZE } from "../constants/media-library-content";
import type { MediaLibraryMemberOption } from "../types";

export type MediaLibraryPageData = {
  list: MediaLibraryListResult;
  members: MediaLibraryMemberOption[];
};

/** Server initial data for the Family media library page. */
export async function loadMediaLibraryPageData(params: {
  actor: Parameters<typeof listFamilyMedia>[0]["actor"];
  familyId: string;
}): Promise<MediaLibraryPageData> {
  const { actor, familyId } = params;
  const db = getPrisma();
  const [list, members] = await Promise.all([
    listFamilyMedia({
      db,
      actor,
      familyId,
      query: { status: "visible", limit: MEDIA_LIBRARY_PAGE_SIZE },
    }),
    db.member.findMany({
      where: { familyId, deletedAt: null },
      select: { id: true, nickname: true },
      orderBy: [{ nickname: "asc" }, { id: "asc" }],
    }),
  ]);
  return {
    list,
    members: members.map((member) => ({ memberId: member.id, nickname: member.nickname })),
  };
}
