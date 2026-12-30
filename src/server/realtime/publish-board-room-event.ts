import type { BoardRoomEventType } from "@/domain/constants/board-realtime";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import { getBoardRoomConfig } from "./board-room-config";

const PUBLISH_TIMEOUT_MS = 3000;

export type PublishBoardRoomEventParams = {
  boardId: string;
  eventType: BoardRoomEventType;
  boardRevision: number;
  payload: Record<string, unknown>;
};

/** Internal Worker call; returns false on any failure so callers never lose a committed mutation. */
export async function publishBoardRoomEvent(params: PublishBoardRoomEventParams): Promise<boolean> {
  const config = getBoardRoomConfig();
  if (!config) return false;
  try {
    const response = await fetch(
      `${config.workerUrl}/internal/boards/${encodeURIComponent(params.boardId)}/events`,
      {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          authorization: `Bearer ${config.internalSecret}`,
        },
        body: JSON.stringify({
          eventType: params.eventType,
          boardRevision: params.boardRevision,
          payload: params.payload,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(PUBLISH_TIMEOUT_MS),
      },
    );
    const envelope = await readApiEnvelope<unknown>(response);
    return envelope.ok;
  } catch {
    return false;
  }
}
