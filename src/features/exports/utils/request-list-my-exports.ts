import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { MyExportListData } from "../types";

export function requestListMyExports(params: {
  cursor?: string;
  limit?: number;
}): ReturnType<typeof getJsonEnvelope<MyExportListData>> {
  const search = new URLSearchParams();
  if (params.cursor) search.set("cursor", params.cursor);
  if (params.limit) search.set("limit", String(params.limit));
  const query = search.toString();
  return getJsonEnvelope<MyExportListData>(`/api/me/exports${query ? `?${query}` : ""}`);
}
