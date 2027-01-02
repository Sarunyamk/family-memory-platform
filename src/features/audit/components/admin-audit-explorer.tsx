"use client";

import { ADMIN_AUDIT_CONTENT } from "../constants/audit-content";
import type { AuditEventView, AuditPageInfo } from "../types";
import { requestListAdminAudit } from "../utils/request-list-admin-audit";
import { AuditExplorer } from "./audit-explorer";

export function AdminAuditExplorer({
  initialEvents,
  initialPageInfo,
}: {
  initialEvents: readonly AuditEventView[];
  initialPageInfo: AuditPageInfo;
}) {
  return (
    <AuditExplorer
      timeZone="Asia/Bangkok"
      initialEvents={initialEvents}
      initialPageInfo={initialPageInfo}
      requestEvents={(query) => requestListAdminAudit({ query })}
      filterIdPrefix="admin-audit"
      emptyAllDescription={ADMIN_AUDIT_CONTENT.emptyAllDescription}
      showFamilyFilter={true}
    />
  );
}
