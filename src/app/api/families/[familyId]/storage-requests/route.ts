import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import {
  createStorageRequestInputSchema,
  listStorageRequestsQuerySchema,
} from "@/domain/schemas/quota";
import { requireCurrentUserSession, requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertStorageRequestCreateReplayAccess,
  createStorageRequest,
  listStorageRequests,
} from "@/server/quotas/storage-requests";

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
      listStorageRequestsQuerySchema,
      Object.fromEntries(url.searchParams.entries()),
    );
    const data = await listStorageRequests({ db, actor, familyId, query });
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
    const body = await readJsonBody(request);
    const input = parseRequestInput(createStorageRequestInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.createStorageRequest,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: familyId,
      authorizeReplay: async (record) => {
        await assertStorageRequestCreateReplayAccess({
          db,
          actor,
          familyId,
          requestId: record.resultResourceId ?? undefined,
        });
      },
      execute: async () => {
        const data = await createStorageRequest({ db, actor, familyId, input, requestId });
        return {
          data,
          status: 201,
          resourceId: data.requestId,
          revision: data.revision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
