import { getPrisma } from "@/server/db/prisma";
import { listBoards } from "@/server/boards/board-read";
import { BOARD_WALL_PAGE_SIZE } from "../constants/boards-content";
import type { BoardListData } from "../types";

export type BoardsPageData = {
  list: BoardListData;
};

/** Server initial data for the Family Boards scrapbook wall page. */
export async function loadBoardsPageData(params: {
  actor: Parameters<typeof listBoards>[0]["actor"];
  familyId: string;
}): Promise<BoardsPageData> {
  const { actor, familyId } = params;
  const list = await listBoards({
    db: getPrisma(),
    actor,
    familyId,
    query: { limit: BOARD_WALL_PAGE_SIZE },
  });
  return { list };
}
