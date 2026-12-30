import type { PrismaClient } from "@/generated/prisma/client";
import type { BoardRoomEventType } from "@/domain/constants/board-realtime";
import { getBoardRoomConfig } from "./board-room-config";
import { publishBoardRoomEvent } from "./publish-board-room-event";

export type NotifyBoardRoomEventParams = {
  db: PrismaClient;
  boardId: string;
  eventType: BoardRoomEventType;
  payload: Record<string, unknown>;
  boardRevision?: number;
};

/**
 * Best-effort post-commit room event publication (IT-014A foundation).
 * Skips when realtime env is not configured and never throws after the DB
 * mutation already committed; durable outbox/retry arrives with IT-014B/C.
 */
export async function notifyBoardRoomEvent(params: NotifyBoardRoomEventParams): Promise<void> {
  if (!getBoardRoomConfig()) return;
  let boardRevision = params.boardRevision;
  if (boardRevision === undefined) {
    try {
      const row = await params.db.board.findUnique({
        where: { id: params.boardId },
        select: { boardRevision: true },
      });
      boardRevision = row?.boardRevision ?? 0;
    } catch {
      boardRevision = 0;
    }
  }
  const published = await publishBoardRoomEvent({
    boardId: params.boardId,
    eventType: params.eventType,
    boardRevision,
    payload: params.payload,
  });
  if (!published) {
    console.error("[realtime] board room event publish failed", {
      boardId: params.boardId,
      eventType: params.eventType,
    });
  }
}
