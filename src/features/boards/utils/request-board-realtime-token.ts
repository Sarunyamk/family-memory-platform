import type { BoardRealtimeTokenView } from "@/domain/schemas/board-realtime";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";

export function requestBoardRealtimeToken(params: {
  familyId: string;
  boardId: string;
}): ReturnType<typeof sendJsonEnvelope<BoardRealtimeTokenView>> {
  return sendJsonEnvelope<BoardRealtimeTokenView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/realtime-token`,
    method: "POST",
  });
}
