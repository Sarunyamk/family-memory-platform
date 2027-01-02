import { randomUUID } from "node:crypto";
import type { User } from "@/generated/prisma/client";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { getPrisma } from "@/server/db/prisma";
import { listFamilyExports } from "@/server/exports/family-exports";
import { ApiError } from "@/server/http/api-error";
import type { FamilyExportPageInfo, FamilyExportView } from "../types";

export type FamilyExportsPageData =
  | { canAccess: false }
  | { canAccess: true; exports: FamilyExportView[]; pageInfo: FamilyExportPageInfo };

const FAMILY_EXPORTS_LIMIT = 20;

/**
 * Loads the actor's first page of Family export jobs for a Family they may
 * export under current role/capability rules. Non-authorized users get no
 * access; follow-up pages use GET /api/families/[familyId]/exports.
 */
export async function loadFamilyExportsPageData(params: {
  actor: User;
  familyId: string;
}): Promise<FamilyExportsPageData> {
  const { actor, familyId } = params;
  try {
    const data = await listFamilyExports({
      db: getPrisma(),
      actor,
      familyId,
      query: { limit: FAMILY_EXPORTS_LIMIT },
      requestId: randomUUID(),
    });
    return { canAccess: true, exports: data.exports, pageInfo: data.pageInfo };
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.code === API_ERROR_CODES.actionForbidden ||
        error.code === API_ERROR_CODES.notFoundOrNoAccess)
    ) {
      return { canAccess: false };
    }
    throw error;
  }
}
