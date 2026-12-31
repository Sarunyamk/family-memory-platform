import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { CapabilityOverrideView, CapabilityOverridePageInfo } from "../types";

export type CapabilityOverrideListResponse = {
  overrides: CapabilityOverrideView[];
  authorizationRevision: number;
  pageInfo: CapabilityOverridePageInfo;
};

export function requestListCapabilityOverrides(params: {
  familyId: string;
  cursor: string;
  limit: number;
}): ReturnType<typeof getJsonEnvelope<CapabilityOverrideListResponse>> {
  const search = new URLSearchParams();
  search.set("cursor", params.cursor);
  search.set("limit", String(params.limit));
  return getJsonEnvelope<CapabilityOverrideListResponse>(
    `/api/families/${encodeURIComponent(params.familyId)}/capability-overrides?${search.toString()}`,
  );
}
