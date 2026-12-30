import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { directAdjustQuotaInputSchema, quotaFeatureSchema } from "@/domain/schemas/quota";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { notFoundOrNoAccessError, validationFailedError } from "@/server/http/api-errors";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { assertQuotaAdjustReplayAccess, directAdjustQuota } from "@/server/quotas/quotas";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; userId: string; feature: string }> };

export async function PUT(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, userId, feature } = await context.params;
    if (!isUuid(familyId) || !isUuid(userId)) throw notFoundOrNoAccessError();
    const parsedFeature = quotaFeatureSchema.safeParse(feature);
    if (!parsedFeature.success) {
      throw validationFailedError([{ field: "feature", code: "INVALID_VALUE" }]);
    }
    const quotaFeature = parsedFeature.data;
    const body = await readJsonBody(request);
    const input = parseRequestInput(directAdjustQuotaInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.adjustQuota,
      idempotencyClass: "K2",
      required: true,
      payload: { ...input, feature: quotaFeature },
      targetContext: `${familyId}:${userId}:${quotaFeature}`,
      authorizeReplay: async () => {
        await assertQuotaAdjustReplayAccess({ db, actor, familyId, targetUserId: userId });
      },
      execute: async () => {
        const data = await directAdjustQuota({
          db,
          actor,
          familyId,
          targetUserId: userId,
          feature: quotaFeature,
          input,
          requestId,
        });
        return {
          data,
          status: 200,
          resourceId: `${userId}:${quotaFeature}`,
          revision: data.quota.revision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
