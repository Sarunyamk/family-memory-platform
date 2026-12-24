import type { MediaLibraryStatusFilter } from "../types";

export type MediaLibraryQueryParams = {
  query?: string;
  status?: MediaLibraryStatusFilter;
  cursor?: string;
  limit?: number;
};

/** Builds the media library query string, omitting empty values. */
export function buildMediaLibraryQueryString(params: MediaLibraryQueryParams): string {
  const search = new URLSearchParams();
  const trimmedQuery = params.query?.trim();
  if (trimmedQuery) search.set("query", trimmedQuery);
  if (params.status) search.set("status", params.status);
  if (params.cursor) search.set("cursor", params.cursor);
  if (params.limit !== undefined) search.set("limit", String(params.limit));
  const serialized = search.toString();
  return serialized.length > 0 ? `?${serialized}` : "";
}
