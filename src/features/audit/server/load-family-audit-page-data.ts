import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { User } from "@/generated/prisma/client";
import { readAuditEvents } from "@/server/audit/read-audit-events";
import { getPrisma } from "@/server/db/prisma";
import { requireFamilyManager } from "@/server/families/family-access";
import { ApiError } from "@/server/http/api-error";
import { AUDIT_PAGE_SIZE } from "../constants/audit-content";
import type { AuditEventView, AuditFilterValues, AuditPageInfo } from "../types";

export type FamilyAuditPageData = {
  canView: boolean;
  events: AuditEventView[];
  pageInfo: AuditPageInfo;
};

/** Loads the first audit page only for a family manager (owner/super admin). */
export async function loadFamilyAuditPageData(params: {
  actor: User;
  familyId: string;
  limit?: number;
  filters?: AuditFilterValues;
}): Promise<FamilyAuditPageData> {
  const db = getPrisma();
  try {
    await requireFamilyManager(db, params.actor, params.familyId);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.code === API_ERROR_CODES.actionForbidden ||
        error.code === API_ERROR_CODES.notFoundOrNoAccess)
    ) {
      return { canView: false, events: [], pageInfo: { nextCursor: null, hasMore: false } };
    }
    throw error;
  }
  const filters = params.filters;
  const data = await readAuditEvents({
    db,
    scope: { kind: "family", familyId: params.familyId },
    query: {
      ...(filters?.action ? { action: filters.action } : {}),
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
