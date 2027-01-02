import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import {
  createFamilyExportInputSchema,
  listFamilyExportsQuerySchema,
} from "@/domain/schemas/exports";
import { requireCurrentUserSession, requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readOptionalJsonBody } from "@/server/http/read-optional-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { getMediaObjectStorage } from "@/server/media/media-object-storage-provider";
import { guardExportCreateUserRateLimit } from "@/server/rate-limit/export-create-rate-limit";
import { createFamilyExportJob, listFamilyExports } from "@/server/exports/family-exports";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId } = await context.params;
    const url = new URL(request.url);
    const query = parseRequestInput(
      listFamilyExportsQuerySchema,
      Object.fromEntries(url.searchParams.entries()),
    );
    const data = await listFamilyExports({ db, actor, familyId, query, requestId });
    return apiJsonResponse(data, requestId);
  });
}

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId } = await context.params;
    await guardExportCreateUserRateLimit(db, actor.id);
    const rawBody = await readOptionalJsonBody(request);
    const input = parseRequestInput(createFamilyExportInputSchema, rawBody ?? {});
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.createFamilyExport,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: familyId,
      execute: async () => {
        const data = await createFamilyExportJob({
          db,
          storage: getMediaObjectStorage(),
          actor,
          familyId,
          requestId,
        });
        return {
          data,
          status: 202,
          resourceId: data.exportId,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
