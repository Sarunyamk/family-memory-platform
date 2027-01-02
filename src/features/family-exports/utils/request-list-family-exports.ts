import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { FamilyExportListData } from "../types";

export function requestListFamilyExports(params: {
  familyId: string;
  cursor?: string;
  limit?: number;
}): ReturnType<typeof getJsonEnvelope<FamilyExportListData>> {
  const search = new URLSearchParams();
  if (params.cursor) search.set("cursor", params.cursor);
  if (params.limit) search.set("limit", String(params.limit));
  const query = search.toString();
  return getJsonEnvelope<FamilyExportListData>(
    `/api/families/${params.familyId}/exports${query ? `?${query}` : ""}`,
  );
}
