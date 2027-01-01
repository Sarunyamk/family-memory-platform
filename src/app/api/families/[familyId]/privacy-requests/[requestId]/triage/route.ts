import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { triagePrivacyRequestInputSchema } from "@/domain/schemas/privacy";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertFamilyPrivacyRequestAccess,
  triageFamilyPrivacyRequest,
} from "@/server/privacy/privacy-request-family";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; requestId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, requestId: privacyRequestId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(triagePrivacyRequestInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.triageFamilyPrivacyRequest,
      idempotencyClass: "K1",
      required: false,
      payload: { privacyRequestId, ...input },
      targetContext: `${familyId}:${privacyRequestId}`,
      authorizeReplay: async () => {
        await assertFamilyPrivacyRequestAccess({
          db,
          actor,
          familyId,
          requestId: privacyRequestId,
        });
      },
      execute: async () => {
        const data = await triageFamilyPrivacyRequest({
          db,
          actor,
          familyId,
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
