import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { createMyExportInputSchema, listMyExportsQuerySchema } from "@/domain/schemas/exports";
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
import { createUserExportJob, listUserExports } from "@/server/exports/me-exports";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const url = new URL(request.url);
    const query = parseRequestInput(
      listMyExportsQuerySchema,
      Object.fromEntries(url.searchParams.entries()),
    );
    const data = await listUserExports({ db, actor, query, requestId });
    return apiJsonResponse(data, requestId);
  });
}

export async function POST(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    await guardExportCreateUserRateLimit(db, actor.id);
    const rawBody = await readOptionalJsonBody(request);
    const input = parseRequestInput(createMyExportInputSchema, rawBody ?? {});
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.createUserExport,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: actor.id,
      execute: async () => {
        const data = await createUserExportJob({
          db,
          storage: getMediaObjectStorage(),
          actor,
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
