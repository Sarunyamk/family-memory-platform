"use client";

import { ADMIN_AUDIT_CONTENT, ADMIN_AUDIT_TIME_ZONE } from "../constants/audit-content";
import type { AuditEventView, AuditFilterValues, AuditPageInfo } from "../types";
import { requestListAdminAudit } from "../utils/request-list-admin-audit";
import { AuditExplorer } from "./audit-explorer";

export function AdminAuditExplorer({
  initialEvents,
  initialPageInfo,
  initialFilters,
}: {
  initialEvents: readonly AuditEventView[];
  initialPageInfo: AuditPageInfo;
  initialFilters?: AuditFilterValues;
}) {
  return (
    <AuditExplorer
      timeZone={ADMIN_AUDIT_TIME_ZONE}
      initialEvents={initialEvents}
      initialPageInfo={initialPageInfo}
      initialFilters={initialFilters}
      requestEvents={(query) => requestListAdminAudit({ query })}
      filterIdPrefix="admin-audit"
      emptyAllDescription={ADMIN_AUDIT_CONTENT.emptyAllDescription}
      showFamilyFilter={true}
    />
  );
}
