import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { StorageRequestListData } from "../types";

export function requestListStorageRequests(params: {
  familyId: string;
  cursor?: string;
  limit?: number;
}): ReturnType<typeof getJsonEnvelope<StorageRequestListData>> {
  const search = new URLSearchParams();
  if (params.cursor) search.set("cursor", params.cursor);
  if (params.limit) search.set("limit", String(params.limit));
  const query = search.toString();
  return getJsonEnvelope<StorageRequestListData>(
    `/api/families/${encodeURIComponent(params.familyId)}/storage-requests${query ? `?${query}` : ""}`,
  );
}
