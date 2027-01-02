"use client";

import { FAMILY_AUDIT_CONTENT } from "../constants/audit-content";
import type { AuditEventView, AuditPageInfo } from "../types";
import { requestListFamilyAudit } from "../utils/request-list-family-audit";
import { AuditExplorer } from "./audit-explorer";

export function FamilyAuditExplorer({
  familyId,
  timeZone,
  initialEvents,
  initialPageInfo,
}: {
  familyId: string;
  timeZone: string;
  initialEvents: readonly AuditEventView[];
  initialPageInfo: AuditPageInfo;
}) {
  return (
    <AuditExplorer
      timeZone={timeZone}
      initialEvents={initialEvents}
      initialPageInfo={initialPageInfo}
      requestEvents={(query) => requestListFamilyAudit({ familyId, query })}
      filterIdPrefix="family-audit"
      emptyAllDescription={FAMILY_AUDIT_CONTENT.emptyAllDescription}
    />
  );
}
