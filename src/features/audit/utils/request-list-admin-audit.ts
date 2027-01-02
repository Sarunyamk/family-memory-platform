import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { AuditQueryParams, FamilyAuditData } from "../types";
import { buildAuditQueryString } from "./build-audit-query-string";

export function requestListAdminAudit(params: {
  query?: AuditQueryParams;
  signal?: AbortSignal;
}): ReturnType<typeof getJsonEnvelope<FamilyAuditData>> {
  const search = buildAuditQueryString(params.query ?? {});
  return getJsonEnvelope<FamilyAuditData>(
    `/api/admin/audit${search}`,
    params.signal ? { signal: params.signal } : {},
  );
}
