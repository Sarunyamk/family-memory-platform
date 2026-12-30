import { getPrisma } from "@/server/db/prisma";
import { listBoards } from "@/server/boards/board-read";
import { BOARD_WALL_PAGE_SIZE } from "../constants/boards-content";
import type { BoardListData, BoardMemberOption } from "../types";

export type BoardsPageData = {
  list: BoardListData;
  members: BoardMemberOption[];
};

/** Server initial data for the Family Boards freeform canvas page. */
export async function loadBoardsPageData(params: {
  actor: Parameters<typeof listBoards>[0]["actor"];
  familyId: string;
}): Promise<BoardsPageData> {
  const { actor, familyId } = params;
  const db = getPrisma();
  const [list, members] = await Promise.all([
    listBoards({
      db,
      actor,
      familyId,
      query: { limit: BOARD_WALL_PAGE_SIZE },
    }),
    db.member.findMany({
      where: { familyId, deletedAt: null },
      select: { id: true, nickname: true, alias: true },
      orderBy: [{ nickname: "asc" }, { id: "asc" }],
    }),
  ]);
  return {
    list,
    members: members.map((member) => ({
      memberId: member.id,
      nickname: member.nickname,
      alias: member.alias,
    })),
  };
}
