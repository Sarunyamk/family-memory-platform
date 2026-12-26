import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { MemoryListData } from "../types";
import { buildMemoriesQueryString, type MemoriesQueryParams } from "./build-memories-query-string";

/** Lists live published/archived memories visible to the current viewer. */
export function requestListMemories(params: {
  familyId: string;
  query?: MemoriesQueryParams;
  signal?: AbortSignal;
}): ReturnType<typeof getJsonEnvelope<MemoryListData>> {
  const search = buildMemoriesQueryString(params.query ?? {});
  return getJsonEnvelope<MemoryListData>(
    `/api/families/${encodeURIComponent(params.familyId)}/memories${search}`,
    params.signal ? { signal: params.signal } : {},
  );
}
