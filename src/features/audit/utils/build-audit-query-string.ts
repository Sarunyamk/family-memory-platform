import type { AuditQueryParams } from "../types";

export function buildAuditQueryString(params: AuditQueryParams): string {
  const search = new URLSearchParams();
  if (params.action) search.set("action", params.action);
  if (params.familyId) search.set("familyId", params.familyId);
  if (params.cursor) search.set("cursor", params.cursor);
  if (params.limit) search.set("limit", String(params.limit));
  const query = search.toString();
  return query.length > 0 ? `?${query}` : "";
}
