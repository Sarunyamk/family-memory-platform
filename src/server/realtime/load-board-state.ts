import type { PrismaClient, User } from "@/generated/prisma/client";
import { isUuid } from "@/lib/validation/is-uuid";
import {
  type BoardActiveEditSummaryView,
  type BoardStateView,
} from "@/domain/schemas/board-realtime";
import type { BoardObjectReactionStateView } from "@/domain/schemas/board-object";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { getBoard } from "@/server/boards/board-read";
import { loadBoardActiveEditSummary } from "@/server/boards/board-edit-session";
import { requestBoardRoomCursor } from "./request-board-room-cursor";

export async function loadBoardState(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
}): Promise<BoardStateView> {
  const { db, actor, familyId, boardId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  // Capture the room cursor before reading committed DB state: events emitted
  // after this cursor are replayed on WS; a race may duplicate an event that
  // is already in the snapshot, never skip one.
  const cursor = await requestBoardRoomCursor(boardId);
  const activeEditSummary: BoardActiveEditSummaryView[] = await loadBoardActiveEditSummary(boardId);
  const detail = await getBoard({ db, actor, familyId, boardId });
  const { objects, ...board } = detail;
  const reactions: BoardObjectReactionStateView[] = [];
  for (const object of objects) {
    if (object.type !== "sticker") reactions.push(object.reactions);
  }
  return {
    stateCursor: cursor.cursor,
    snapshotVersion: `snap:${cursor.epoch}:${cursor.sequence}:${detail.boardRevision}`,
    board,
    objects,
    reactions,
    activeEditSummary,
  };
}
