import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { approveQuotaRequestInputSchema } from "@/domain/schemas/quota";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { approveQuotaRequest, assertQuotaRequestReplayAccess } from "@/server/quotas/quotas";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; requestId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, requestId: quotaRequestId } = await context.params;
    if (!isUuid(familyId) || !isUuid(quotaRequestId)) throw notFoundOrNoAccessError();
    const body = await readJsonBody(request);
    const input = parseRequestInput(approveQuotaRequestInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.approveQuotaRequest,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${quotaRequestId}`,
      authorizeReplay: async () => {
        await assertQuotaRequestReplayAccess({
          db,
          actor,
          familyId,
          requestId: quotaRequestId,
          mode: "manager",
        });
      },
      execute: async () => {
        const data = await approveQuotaRequest({
          db,
          actor,
          familyId,
          requestId: quotaRequestId,
          input,
          requestIdForAudit: requestId,
        });
        return {
          data,
          status: 200,
          resourceId: quotaRequestId,
          revision: data.request.revision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
