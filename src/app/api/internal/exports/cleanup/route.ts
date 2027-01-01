import { randomUUID } from "node:crypto";
import { getPrisma } from "@/server/db/prisma";
import { getServerEnv } from "@/server/env";
import { cleanupExpiredExportArtifacts } from "@/server/exports/export-cleanup";
import { serviceUnavailableError, unauthenticatedError } from "@/server/http/api-errors";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { runApiRoute } from "@/server/http/run-api-route";
import { getMediaObjectStorage } from "@/server/media/media-object-storage-provider";
import { internalBearerMatches } from "@/server/realtime/internal-bearer";

export const dynamic = "force-dynamic";

/**
 * Internal cleanup hook for schedulers: deletes expired/failed export
 * artifacts from private object storage. Protected by EXPORT_CLEANUP_SECRET
 * (Bearer); no cookies/session, no URLs or secrets are logged.
 */
export async function POST(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const secret = getServerEnv().EXPORT_CLEANUP_SECRET;
    if (!secret) throw serviceUnavailableError();
    const authorization = request.headers.get("authorization") ?? "";
    if (!internalBearerMatches(authorization, secret)) throw unauthenticatedError();
    const db = getPrisma();
    const storage = getMediaObjectStorage();
    const data = await cleanupExpiredExportArtifacts({ db, storage, requestId });
    return apiJsonResponse(data, requestId);
  });
}
