import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { issueOwnRecoveryCodes } from "@/server/auth/user-recovery-codes";
import { redactIssuedUserRecoveryCodesForReplay } from "@/server/auth/user-recovery-codes-idempotency-result";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.issueOwnRecoveryCodes,
      idempotencyClass: "K2",
      required: true,
      payload: { operation: "issue" },
      targetContext: actor.id,
      serializeResult: redactIssuedUserRecoveryCodesForReplay,
      execute: async () => {
        const data = await issueOwnRecoveryCodes({ actor, requestId, db });
        return { data, status: 201, resourceId: actor.id };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
