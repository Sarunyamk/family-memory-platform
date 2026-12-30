import type { BoardStateView } from "@/domain/schemas/board-realtime";
import { getJsonEnvelope } from "@/lib/api/get-json-envelope";

export function requestGetBoardState(params: {
  familyId: string;
  boardId: string;
  signal?: AbortSignal;
}): ReturnType<typeof getJsonEnvelope<BoardStateView>> {
  return getJsonEnvelope<BoardStateView>(
    `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/state`,
    params.signal ? { signal: params.signal } : {},
  );
}
