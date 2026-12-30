import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { BoardDetailView } from "../types";

export function requestGetBoard(params: {
  familyId: string;
  boardId: string;
  signal?: AbortSignal;
}): ReturnType<typeof getJsonEnvelope<BoardDetailView>> {
  return getJsonEnvelope<BoardDetailView>(
    `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}`,
    params.signal ? { signal: params.signal } : {},
  );
}
