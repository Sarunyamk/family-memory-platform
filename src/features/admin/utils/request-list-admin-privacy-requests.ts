import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { AdminPrivacyRequestFilters, AdminPrivacyRequestListData } from "../types";

export function requestListAdminPrivacyRequests(params: {
  filters: AdminPrivacyRequestFilters;
  cursor?: string;
  limit?: number;
}): ReturnType<typeof getJsonEnvelope<AdminPrivacyRequestListData>> {
  const search = new URLSearchParams();
  if (params.filters.state) search.set("state", params.filters.state);
  if (params.filters.type) search.set("type", params.filters.type);
  if (params.filters.requesterKind) {
    search.set("requesterKind", params.filters.requesterKind);
  }
  if (params.cursor) search.set("cursor", params.cursor);
  if (params.limit) search.set("limit", String(params.limit));
  const query = search.toString();
  return getJsonEnvelope<AdminPrivacyRequestListData>(
    `/api/admin/privacy-requests${query ? `?${query}` : ""}`,
  );
}
