import type { PrismaClient } from "@/generated/prisma/client";
import {
  EXPORT_AUDIT_ACTIONS,
  EXPORT_CLEANUP_DEFAULT_BATCH,
  EXPORT_CLEANUP_MAX_BATCH,
} from "@/domain/constants/exports";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import type { MediaObjectStorage } from "@/server/media/media-object-storage";

export type ExportCleanupResult = {
  scanned: number;
  cleaned: number;
  failed: number;
};

/**
 * Deletes private R2 artifacts for expired/failed export jobs and clears the
 * stored artifact reference. Safe to run repeatedly; failures leave the row
 * untouched so a later run can retry.
 */
export async function cleanupExpiredExportArtifacts(params: {
  db: PrismaClient;
  storage: MediaObjectStorage;
  requestId: string;
  now?: Date;
  limit?: number;
}): Promise<ExportCleanupResult> {
  const { db, storage, requestId } = params;
  const now = params.now ?? new Date();
  const requestedLimit = params.limit ?? EXPORT_CLEANUP_DEFAULT_BATCH;
  const limit = Math.min(Math.max(requestedLimit, 1), EXPORT_CLEANUP_MAX_BATCH);
  const jobs = await db.exportJob.findMany({
    where: { status: { in: ["expired", "failed"] }, artifactKey: { not: null } },
    orderBy: [{ expiresAt: "asc" }, { id: "asc" }],
    take: limit,
    select: {
      id: true,
      familyId: true,
      kind: true,
      format: true,
      status: true,
      artifactKey: true,
    },
  });
  let cleaned = 0;
  let failed = 0;
  for (const job of jobs) {
    const artifactKey = job.artifactKey;
    if (!artifactKey) continue;
    try {
      await storage.deleteObject({ key: artifactKey });
    } catch {
      failed += 1;
      continue;
    }
    const updated = await db.exportJob.updateMany({
      where: { id: job.id, artifactKey, status: { in: ["expired", "failed"] } },
      data: { artifactKey: null, artifactBytes: null, updatedAt: now },
    });
    if (updated.count !== 1) continue;
    cleaned += 1;
    await writeAuditEvent(db, {
      action: EXPORT_AUDIT_ACTIONS.cleanup,
      actorUserId: null,
      actorRoleSummary: "system",
      familyId: job.familyId,
      targetType: "export_job",
      targetId: job.id,
      outcome: "success",
      requestId,
      changeSummary: {
        kind: job.kind,
        format: job.format,
        previousStatus: job.status,
        artifactDeleted: true,
      },
    });
  }
  return { scanned: jobs.length, cleaned, failed };
}
