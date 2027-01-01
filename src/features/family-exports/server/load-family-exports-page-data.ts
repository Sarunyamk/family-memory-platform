import { randomUUID } from "node:crypto";
import type { User } from "@/generated/prisma/client";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { getPrisma } from "@/server/db/prisma";
import { expireOverdueExportsForActor } from "@/server/exports/export-job-helpers";
import { toExportJobView } from "@/server/exports/me-exports";
import { requireFamilyExportAccess } from "@/server/exports/family-exports";
import { ApiError } from "@/server/http/api-error";
import type { FamilyExportView } from "../types";

export type FamilyExportsPageData =
  { canAccess: false } | { canAccess: true; exports: FamilyExportView[] };

const FAMILY_EXPORTS_LIMIT = 20;

/**
 * Loads the actor's recent Family export jobs for a Family they may export
 * under current role/capability rules. Non-authorized users get no access.
 */
export async function loadFamilyExportsPageData(params: {
  actor: User;
  familyId: string;
}): Promise<FamilyExportsPageData> {
  const { actor, familyId } = params;
  const db = getPrisma();
  try {
    await requireFamilyExportAccess(db, actor, familyId);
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
  await expireOverdueExportsForActor(db, {
    actorUserId: actor.id,
    requestId: randomUUID(),
    now: new Date(),
  });
  const rows = await db.exportJob.findMany({
    where: { actorUserId: actor.id, familyId, kind: "family" },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: FAMILY_EXPORTS_LIMIT,
  });
  return { canAccess: true, exports: rows.map((row) => toExportJobView(row)) };
}
