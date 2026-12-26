import type { MemoryListStatusFilter } from "../types";

export type MemoriesQueryParams = {
  cursor?: string;
  limit?: number;
  status?: MemoryListStatusFilter;
};

export function buildMemoriesQueryString(params: MemoriesQueryParams): string {
  const search = new URLSearchParams();
  if (params.status && params.status !== "all") search.set("status", params.status);
  if (params.cursor) search.set("cursor", params.cursor);
  if (params.limit) search.set("limit", String(params.limit));
  const query = search.toString();
  return query.length > 0 ? `?${query}` : "";
}
