import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { BoardListData } from "../types";

export function requestListBoards(params: {
  familyId: string;
  cursor?: string | null;
  limit: number;
  signal?: AbortSignal;
}): ReturnType<typeof getJsonEnvelope<BoardListData>> {
  const query = new URLSearchParams({ limit: String(params.limit) });
  if (params.cursor) query.set("cursor", params.cursor);
  return getJsonEnvelope<BoardListData>(
    `/api/families/${encodeURIComponent(params.familyId)}/boards?${query.toString()}`,
    params.signal ? { signal: params.signal } : {},
  );
}
