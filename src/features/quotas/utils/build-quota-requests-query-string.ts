import type { QuotaRequestQueryParams } from "../types";

export function buildQuotaRequestsQueryString(params: QuotaRequestQueryParams): string {
  const search = new URLSearchParams();
  if (params.userId) search.set("userId", params.userId);
  if (params.cursor) search.set("cursor", params.cursor);
  if (params.limit) search.set("limit", String(params.limit));
  const query = search.toString();
  return query.length > 0 ? `?${query}` : "";
}
