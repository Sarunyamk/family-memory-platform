import {
  boardRoomCursorDataSchema,
  type BoardRoomCursorData,
} from "@/domain/schemas/board-realtime";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import { serviceUnavailableError } from "@/server/http/api-errors";
import { getBoardRoomConfig } from "./board-room-config";

const CURSOR_TIMEOUT_MS = 5000;

export async function requestBoardRoomCursor(boardId: string): Promise<BoardRoomCursorData> {
  const config = getBoardRoomConfig();
  if (!config) throw serviceUnavailableError();
  let response: Response;
  try {
    response = await fetch(
      `${config.workerUrl}/internal/boards/${encodeURIComponent(boardId)}/cursor`,
      {
        method: "GET",
        headers: {
          accept: "application/json",
          authorization: `Bearer ${config.internalSecret}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(CURSOR_TIMEOUT_MS),
      },
    );
  } catch {
    throw serviceUnavailableError();
  }
  const envelope = await readApiEnvelope<unknown>(response);
  if (!envelope.ok) throw serviceUnavailableError();
  const parsed = boardRoomCursorDataSchema.safeParse(envelope.data);
  if (!parsed.success) throw serviceUnavailableError();
  return parsed.data;
}
