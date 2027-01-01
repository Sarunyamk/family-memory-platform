import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { createMyPrivacyRequestInputSchema } from "@/domain/schemas/privacy";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertOwnPrivacyRequestAccess,
  createOwnPrivacyRequest,
  listOwnPrivacyRequests,
} from "@/server/privacy/privacy-requests";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const requests = await listOwnPrivacyRequests({ db, actor });
    return apiJsonResponse({ requests }, requestId);
  });
}

export async function POST(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const body = await readJsonBody(request);
    const input = parseRequestInput(createMyPrivacyRequestInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.createPrivacyRequest,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: actor.id,
      authorizeReplay: async (record) => {
        await assertOwnPrivacyRequestAccess({
          db,
          actor,
          requestId: record.resultResourceId,
        });
      },
      execute: async () => {
        const data = await createOwnPrivacyRequest({ db, actor, input, requestId });
        return {
          data,
          status: 201,
          resourceId: data.requestId,
          revision: data.requestRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
