import type { PrismaClient } from "@/generated/prisma/client";
import type { BoardRoomEventType } from "@/domain/constants/board-realtime";
import { logServerError } from "@/server/observability/server-logger";
import { enqueueBoardRoomOutboxEvent, flushBoardRoomOutboxForBoard } from "./board-room-outbox";
import { getBoardRoomConfig } from "./board-room-config";

export type NotifyBoardRoomEventParams = {
  db: PrismaClient;
  boardId: string;
  eventType: BoardRoomEventType;
  payload: Record<string, unknown>;
  boardRevision?: number;
};

/**
 * Best-effort durable post-commit room event publication: enqueue to the
 * board_room_outbox table, then flush pending rows oldest-first. Skips when
 * realtime env is unset and never throws after the DB mutation committed.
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
  const enqueued = await enqueueBoardRoomOutboxEvent({
    db: params.db,
    boardId: params.boardId,
    eventType: params.eventType,
    boardRevision,
    payload: params.payload,
  });
  if (!enqueued) {
    logServerError("realtime.room_event_enqueue_failed", {
      boardId: params.boardId,
      eventType: params.eventType,
    });
    return;
  }
  const flushed = await flushBoardRoomOutboxForBoard(params.db, params.boardId);
  if (flushed.failed) {
    logServerError("realtime.room_event_publish_deferred", {
      boardId: params.boardId,
      eventType: params.eventType,
    });
  }
}
