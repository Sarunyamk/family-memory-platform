import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { awaitRequesterPrivacyRequestInputSchema } from "@/domain/schemas/privacy";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { awaitRequesterAdminPrivacyRequest } from "@/server/privacy/privacy-request-admin";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ requestId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    assertSuperAdmin(actor);
    const { requestId: privacyRequestId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(awaitRequesterPrivacyRequestInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.awaitRequesterPrivacyRequest,
      idempotencyClass: "K1",
      required: false,
      payload: { privacyRequestId, ...input },
      targetContext: privacyRequestId,
      execute: async () => {
        const data = await awaitRequesterAdminPrivacyRequest({
          db,
          actor,
          requestId: privacyRequestId,
          input,
          auditRequestId: requestId,
        });
        return {
          data,
          status: 200,
          resourceId: data.requestId,
          revision: data.requestRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
