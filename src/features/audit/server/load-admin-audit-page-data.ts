import type { User } from "@/generated/prisma/client";
import { readAuditEvents } from "@/server/audit/read-audit-events";
import { getPrisma } from "@/server/db/prisma";
import { isPlatformSuperAdmin } from "@/server/families/family-access";
import { AUDIT_PAGE_SIZE } from "../constants/audit-content";
import type { AuditEventView, AuditFilterValues, AuditPageInfo } from "../types";

export type AdminAuditPageData = {
  canView: boolean;
  events: AuditEventView[];
  pageInfo: AuditPageInfo;
};

/** Loads the first platform audit page only for Platform Super Admin. */
export async function loadAdminAuditPageData(params: {
  actor: User;
  limit?: number;
  filters?: AuditFilterValues;
}): Promise<AdminAuditPageData> {
  if (!isPlatformSuperAdmin(params.actor)) {
    return {
      canView: false,
      events: [],
      pageInfo: { nextCursor: null, hasMore: false },
    };
  }
  const filters = params.filters;
  const data = await readAuditEvents({
    db: getPrisma(),
    scope: { kind: "platform" },
    query: {
      ...(filters?.action ? { action: filters.action } : {}),
      ...(filters?.familyId ? { familyId: filters.familyId } : {}),
      ...(filters?.from ? { from: filters.from } : {}),
      ...(filters?.to ? { to: filters.to } : {}),
      limit: params.limit ?? AUDIT_PAGE_SIZE,
    },
  });
  return {
    canView: true,
    events: data.events as AuditEventView[],
    pageInfo: data.pageInfo,
  };
}
