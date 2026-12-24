import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { MediaLibraryListData } from "../types";
import {
  buildMediaLibraryQueryString,
  type MediaLibraryQueryParams,
} from "./build-media-library-query-string";

/** Lists currently visible Family media (or manager-only hidden media). */
export function requestListMediaLibrary(params: {
  familyId: string;
  query?: MediaLibraryQueryParams;
  signal?: AbortSignal;
}): ReturnType<typeof getJsonEnvelope<MediaLibraryListData>> {
  const search = buildMediaLibraryQueryString(params.query ?? {});
  return getJsonEnvelope<MediaLibraryListData>(
    `/api/families/${encodeURIComponent(params.familyId)}/media${search}`,
    params.signal ? { signal: params.signal } : {},
  );
}
