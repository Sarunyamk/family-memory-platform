import type { AuditFilterValues } from "../types";
import { buildAuditQueryString } from "./build-audit-query-string";

export function buildAuditFilterUrl(pathname: string, filters: AuditFilterValues): string {
  const search = buildAuditQueryString({
    action: filters.action.length > 0 ? filters.action : undefined,
    familyId: filters.familyId.length > 0 ? filters.familyId : undefined,
    from: filters.from.length > 0 ? filters.from : undefined,
    to: filters.to.length > 0 ? filters.to : undefined,
  });
  return `${pathname}${search}`;
}
