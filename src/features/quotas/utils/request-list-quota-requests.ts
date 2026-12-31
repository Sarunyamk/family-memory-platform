import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { QuotaRequestListData, QuotaRequestQueryParams } from "../types";
import { buildQuotaRequestsQueryString } from "./build-quota-requests-query-string";

export function requestListQuotaRequests(params: {
  familyId: string;
  query?: QuotaRequestQueryParams;
}): ReturnType<typeof getJsonEnvelope<QuotaRequestListData>> {
  const search = buildQuotaRequestsQueryString(params.query ?? {});
  return getJsonEnvelope<QuotaRequestListData>(
    `/api/families/${encodeURIComponent(params.familyId)}/quota-requests${search}`,
  );
}
