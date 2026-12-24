import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { MediaLibraryDetailView } from "../types";

/** Loads media source metadata and visible-reference impact. */
export function requestMediaLibraryDetail(params: {
  familyId: string;
  mediaId: string;
  signal?: AbortSignal;
}): ReturnType<typeof getJsonEnvelope<MediaLibraryDetailView>> {
  return getJsonEnvelope<MediaLibraryDetailView>(
    `/api/families/${encodeURIComponent(params.familyId)}/media/${encodeURIComponent(params.mediaId)}`,
    params.signal ? { signal: params.signal } : {},
  );
}
